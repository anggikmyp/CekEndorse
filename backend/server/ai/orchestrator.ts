import "server-only";
import { randomUUID } from "node:crypto";
import {
  AGENT_PROMPT_VERSION,
  AGENT_SYSTEM_PROMPT,
  buildAgentInitialUserPrompt,
} from "@/server/ai/prompts/agent";
import {
  buildExtractionUserPrompt,
  EXTRACTION_SYSTEM_PROMPT,
} from "@/server/ai/prompts/extraction";
import type {
  AiConversationMessage,
  AiProvider,
  AiTokenUsage,
} from "@/server/ai/provider";
import {
  computeDeterministicMissingFields,
  validateAndNormalizeExtraction,
  type OfferExtractionResult,
} from "@/server/ai/schemas/extraction";
import {
  AGENT_TOOL_DEFINITIONS,
  validateAgentToolCall,
  type DraftReplyToolInput,
} from "@/server/ai/tool-registry";
import type { AllowedToolName } from "@/server/policies/tool-tiers";
import type { CreatorEventRecord } from "@/server/repositories/schedule.repository";
import { computePayloadHash } from "@/server/security/payload-hash";
import {
  calculateDeterministicPrice,
  inferUsageRightsTierFromText,
  type CalculatePriceInput,
  type PriceCalculationResult,
  type SavedRateCardLookup,
} from "@/server/tools/calculate-price";
import {
  runDeterministicRiskCheck,
  type RiskAssessmentResult,
} from "@/server/tools/check-risk";
import {
  DEFAULT_SCHEDULE_TIMEZONE,
  evaluateScheduleConflicts,
  type ScheduleCheckResult,
} from "@/server/tools/check-schedule";
import type { RiskLevel, ToolTier } from "@/types/domain";

export const DEFAULT_MAX_AGENT_TOOL_CALLS = 6;
export const DEFAULT_AGENT_RUN_TIMEOUT_MS = 55_000;
export const APPROVAL_DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface AgentToolCallTrace {
  toolName: string;
  toolTier: ToolTier;
  status: "succeeded" | "awaiting_approval" | "denied" | "failed";
  riskLevel: RiskLevel | null;
  safeInputSummary: string;
  safeResultSummary: string;
  errorCode: string | null;
  proposalId?: string;
}

export interface ProposedApprovalItem {
  localProposalId: string;
  toolName: Extract<AllowedToolName, "save_deal" | "create_reminder" | "send_email">;
  toolTier: 1 | 2;
  payloadSnapshot: Record<string, unknown>;
  payloadHash: string;
  idempotencyKey: string;
  expiresAt: Date;
}

export interface AgentPlanOutput {
  strategy: "accept" | "negotiate" | "ask_details" | "reject";
  reasoning: string;
  summary: string;
  stepsExecuted: string[];
}

export interface BoundedAgentRunResult {
  extractedData: OfferExtractionResult;
  riskAssessment: RiskAssessmentResult;
  pricingSuggestion: PriceCalculationResult | null;
  scheduleCheck: ScheduleCheckResult | null;
  agentPlan: AgentPlanOutput;
  draftReply: string;
  toolCalls: AgentToolCallTrace[];
  proposedApprovals: ProposedApprovalItem[];
  toolCallCount: number;
  maxToolCalls: number;
  provider: string;
  model: string;
  promptVersion: string;
  latencyMs: number;
  usage: AiTokenUsage;
  limitReached: boolean;
}

export interface BrandReplyContextItem {
  decision: string | null;
  rawBody: string;
  redactedBody: string;
}

export interface BoundedAgentRunInput {
  offerId: string;
  creatorId: string;
  rawOfferText: string;
  redactedOfferText: string;
  brandReplies?: BrandReplyContextItem[];
  source: string;
  sourcePlatform: string | null;
  knownBrandEmail: string | null;
  savedRateCards: SavedRateCardLookup;
  creatorEvents: readonly CreatorEventRecord[];
  maxToolCalls?: number;
  timeoutMs?: number;
  requestId?: string;
  now?: Date;
}

function emptyExtraction(): OfferExtractionResult {
  const base = {
    brandName: null,
    contentItems: [],
    budget: { amount: null, currency: "IDR" },
    deadline: null,
    usageRights: null,
    revisions: null,
    paymentTerms: null,
  };
  return {
    ...base,
    missingFields: computeDeterministicMissingFields(base),
  };
}

function buildFallbackPlanAndDraft(params: {
  extractedData: OfferExtractionResult;
  riskAssessment: RiskAssessmentResult;
  pricingSuggestion: PriceCalculationResult | null;
  scheduleCheck: ScheduleCheckResult | null;
  stepsExecuted: string[];
}): { plan: AgentPlanOutput; draftReply: string } {
  const brandLabel = params.extractedData.brandName ?? "Kak/Tim Brand";

  if (params.riskAssessment.riskLevel === "high") {
    const reasons = params.riskAssessment.flags
      .filter((f) => f.severity === "high")
      .map((f) => f.title)
      .join("; ");
    return {
      plan: {
        strategy: "reject",
        reasoning: `Terdeteksi sinyal risiko tinggi (${reasons}). Disarankan tidak melanjutkan kerja sama atau verifikasi dulu melalui kanal resmi tanpa mengirim OTP, dana, atau login melalui tautan.`,
        summary:
          "Tawaran memiliki indikator risiko tinggi. Sistem menahan usulan aksi otomatis demi keamanan kreator.",
        stepsExecuted: params.stepsExecuted,
      },
      draftReply: `Halo ${brandLabel}, terima kasih atas tawarannya. Mohon maaf, saat ini saya belum dapat melanjutkan kerja sama ini karena terdapat beberapa prosedur yang tidak sesuai dengan kebijakan keamanan saya. Terima kasih atas pengertiannya.`,
    };
  }

  const missing = params.extractedData.missingFields;
  if (missing.length >= 3) {
    return {
      plan: {
        strategy: "ask_details",
        reasoning: `Beberapa informasi inti belum lengkap (${missing.join(", ")}). Minta kejelasan tertulis sebelum menyepakati harga dan jadwal.`,
        summary:
          "Informasi inti tawaran belum lengkap. Agen menyarankan meminta detail syarat terlebih dahulu.",
        stepsExecuted: params.stepsExecuted,
      },
      draftReply: `Halo ${brandLabel}, terima kasih atas tawaran kerja samanya! Agar saya bisa meninjau lebih lanjut, boleh dibantu informasikan detail berikut: ${missing.join(", ")}? Terima kasih banyak.`,
    };
  }

  const needsNegotiation =
    params.pricingSuggestion?.comparison.status === "below_suggested" ||
    params.scheduleCheck?.hasConflict ||
    params.riskAssessment.flags.some((f) => f.code === "broad_usage_rights");

  if (needsNegotiation) {
    const points: string[] = [];
    if (
      params.pricingSuggestion &&
      params.pricingSuggestion.comparison.status === "below_suggested"
    ) {
      points.push(
        `usulan tarif Rp${params.pricingSuggestion.suggestedPrice.toLocaleString("id-ID")} sesuai komponen produksi & hak pakai`,
      );
    }
    if (params.riskAssessment.flags.some((f) => f.code === "broad_usage_rights")) {
      points.push("pembatasan durasi hak pakai iklan (misalnya 30 hari)");
    }
    if (params.scheduleCheck?.hasConflict) {
      const alt = params.scheduleCheck.suggestedAvailableDates[0];
      points.push(
        alt
          ? `penyesuaian tanggal tayang ke ${alt} karena jadwal sebelumnya bentrok`
          : "penyesuaian tanggal tayang karena jadwal bentrok",
      );
    }

    return {
      plan: {
        strategy: "negotiate",
        reasoning: `Perlu negosiasi pada: ${points.join("; ")}.`,
        summary:
          "Tawaran berpotensi dilanjutkan dengan negosiasi harga, hak pakai, atau jadwal.",
        stepsExecuted: params.stepsExecuted,
      },
      draftReply: `Halo ${brandLabel}, terima kasih atas tawarannya! Saya tertarik bekerja sama, namun izin mengusulkan penyesuaian pada ${points.join(", ")}. Apakah skema tersebut memungkinkan dari tim ${brandLabel}? Terima kasih.`,
    };
  }

  return {
    plan: {
      strategy: "accept",
      reasoning:
        "Syarat inti cukup jelas, risiko rendah, jadwal tidak bentrok, dan anggaran berada dalam kisaran wajar.",
      summary:
        "Tawaran terlihat wajar dan siap ditindaklanjuti setelah kreator meninjau pratinjau balasan.",
      stepsExecuted: params.stepsExecuted,
    },
    draftReply: `Halo ${brandLabel}, terima kasih atas tawarannya! Syarat yang disampaikan sudah cukup jelas dan saya bersedia melanjutkan kerja sama ini. Boleh dibantu kirimkan brief lengkap serta detail administrasinya? Terima kasih.`,
  };
}

/**
 * Bounded multi-step AI Agent Orchestrator (Phase B6.1–B6.3).
 *
 * SECURITY INVARIANTS:
 * 1. Hard-capped at <= 6 tool calls per run (matches DB constraint & PRD 9.4).
 * 2. Model ONLY sees redacted text wrapped in <untrusted_offer_text> delimiters.
 * 3. Every tool call is validated against the backend allowlist (TOOL_TIER_POLICY).
 * 4. Tier 0 tools run deterministically in backend within creator's tenant scope.
 * 5. Tier 1 & Tier 2 tools NEVER execute here — they produce canonical
 *    Pending Approval proposals with SHA-256 payload hashes.
 * 6. Deterministic risk check ALWAYS executes as a safety net so prompt injection
 *    cannot suppress phishing/scam warnings.
 */
export async function runBoundedOfferAgent(
  provider: AiProvider,
  input: BoundedAgentRunInput,
): Promise<BoundedAgentRunResult> {
  if (!provider.completeWithTools) {
    throw new Error(
      "Configured AI provider does not support native function/tool calling.",
    );
  }

  const maxToolCalls = Math.max(
    1,
    Math.min(6, input.maxToolCalls ?? DEFAULT_MAX_AGENT_TOOL_CALLS),
  );
  const timeoutMs = input.timeoutMs ?? DEFAULT_AGENT_RUN_TIMEOUT_MS;
  const now = input.now ?? new Date();
  const startedWallClock = Date.now();

  const messages: AiConversationMessage[] = [
    { role: "system", content: AGENT_SYSTEM_PROMPT },
    {
      role: "user",
      content: buildAgentInitialUserPrompt({
        redactedOfferText: input.redactedOfferText,
        source: input.source,
        sourcePlatform: input.sourcePlatform,
        knownBrandEmail: input.knownBrandEmail,
        hasSavedRateCard: Object.keys(input.savedRateCards).length > 0,
        redactedBrandReplies: (input.brandReplies ?? []).map((reply) => ({
          decision: reply.decision,
          body: reply.redactedBody,
        })),
      }),
    },
  ];

  // Combine original offer text and any brand negotiation replies for deterministic
  // risk inspection so phishing links/OTP/upfront payments injected in follow-up replies
  // are ALWAYS detected without opening URLs (FR-21, FR-22).
  const combinedRawTextForRisk = [
    input.rawOfferText,
    ...(input.brandReplies ?? []).map((r) => r.rawBody),
  ]
    .filter((chunk) => chunk.trim().length > 0)
    .join("\n\n");

  let extractedData: OfferExtractionResult | null = null;
  let riskAssessment: RiskAssessmentResult | null = null;
  let pricingSuggestion: PriceCalculationResult | null = null;
  let scheduleCheck: ScheduleCheckResult | null = null;
  let draftFromTool: DraftReplyToolInput | null = null;
  let finalAssistantSummary = "";

  const toolCalls: AgentToolCallTrace[] = [];
  const proposedApprovals: ProposedApprovalItem[] = [];
  let modelUsed = provider.modelName;
  let totalLatencyMs = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTokens = 0;
  let limitReached = false;

  // Pre-compute deterministic risk signals (never fetches URLs, purely local)
  // so high-risk phishing/injection texts still produce safe output even if
  // an upstream LLM safety filter returns an empty response.
  const preCheckRisk = runDeterministicRiskCheck({
    rawText: combinedRawTextForRisk,
  });

  // Bounded turn loop: at most maxToolCalls + 1 LLM turns
  const maxTurns = maxToolCalls + 1;
  for (let turn = 0; turn < maxTurns; turn += 1) {
    const remainingBudgetMs = timeoutMs - (Date.now() - startedWallClock);
    if (remainingBudgetMs <= 500 || (turn > 0 && remainingBudgetMs < 3_500)) {
      break;
    }

    // Avoid an extra summary-only LLM round trip once the tool budget is full and
    // we already have a structured draft or a high-risk rejection assessment.
    if (
      turn > 0 &&
      toolCalls.length >= maxToolCalls &&
      (draftFromTool !== null || riskAssessment?.riskLevel === "high")
    ) {
      break;
    }

    const canCallMoreTools = toolCalls.length < maxToolCalls;
    let llmResponse;
    try {
      llmResponse = await provider.completeWithTools({
        messages,
        tools: canCallMoreTools ? [...AGENT_TOOL_DEFINITIONS] : [],
        toolChoice: canCallMoreTools ? "auto" : "none",
        temperature: 0,
        maxOutputTokens: 1_500,
        timeoutMs: Math.min(remainingBudgetMs, 25_000),
        requestId: input.requestId,
      });
    } catch (error) {
      // Graceful degradation:
      // 1) If tools already ran (turn > 0), keep tool results and synthesize summary.
      if (turn > 0) {
        break;
      }

      // 2) On turn === 0 (e.g., chosen model doesn't support native tool calling or throttled),
      // attempt a bounded single-turn structured JSON extraction via provider.complete(), then let
      // deterministic backend engines (risk, pricing, schedule) & approval queue complete the flow.
      const fallbackRemainingMs = timeoutMs - (Date.now() - startedWallClock);
      if (fallbackRemainingMs > 1_500 && typeof provider.complete === "function") {
        try {
          const fallbackRes = await provider.complete({
            systemPrompt: EXTRACTION_SYSTEM_PROMPT,
            userPrompt: buildExtractionUserPrompt(input.redactedOfferText),
            jsonMode: true,
            temperature: 0,
            maxOutputTokens: 900,
            timeoutMs: Math.min(fallbackRemainingMs, 15_000),
            requestId: input.requestId,
          });

          if (fallbackRes && typeof fallbackRes.content === "string") {
            modelUsed = fallbackRes.model;
            totalLatencyMs += fallbackRes.latencyMs;
            if (fallbackRes.usage) {
              totalPromptTokens += fallbackRes.usage.promptTokens ?? 0;
              totalCompletionTokens += fallbackRes.usage.completionTokens ?? 0;
              totalTokens += fallbackRes.usage.totalTokens ?? 0;
            }

            const normalized = validateAndNormalizeExtraction(fallbackRes.content);
            if (normalized.success) {
              extractedData = normalized.data;
              toolCalls.push({
                toolName: "extract_offer",
                toolTier: 0,
                status: "succeeded",
                riskLevel: null,
                safeInputSummary: `offer_id=${input.offerId};fallback=structured_complete`,
                safeResultSummary: `missing_fields=${extractedData.missingFields.length};content_items=${extractedData.contentItems.length}`,
                errorCode: null,
              });
              break;
            }
          }
        } catch {
          // Fall through to high-risk check or rethrow below
        }
      }

      // 3) If offer is deterministically HIGH risk (phishing/injection) and LLM refused/failed,
      // STILL continue so deterministic risk flags and creator protection are returned.
      if (preCheckRisk.riskLevel === "high") {
        break;
      }

      throw error;
    }

    modelUsed = llmResponse.model;
    totalLatencyMs += llmResponse.latencyMs;
    if (llmResponse.usage) {
      totalPromptTokens += llmResponse.usage.promptTokens ?? 0;
      totalCompletionTokens += llmResponse.usage.completionTokens ?? 0;
      totalTokens += llmResponse.usage.totalTokens ?? 0;
    }

    messages.push({
      role: "assistant",
      content: llmResponse.content || null,
      toolCalls:
        llmResponse.toolCalls.length > 0 ? llmResponse.toolCalls : undefined,
    });

    if (llmResponse.toolCalls.length === 0) {
      finalAssistantSummary = llmResponse.content;
      break;
    }

    for (const call of llmResponse.toolCalls) {
      if (toolCalls.length >= maxToolCalls) {
        limitReached = true;
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: call.name,
          content: JSON.stringify({
            status: "denied",
            errorCode: "TOOL_CALL_LIMIT_REACHED",
            message: `Batas maksimal ${maxToolCalls} pemanggilan tool tercapai. Hentikan pemanggilan tool dan buat ringkasan akhir.`,
          }),
        });
        continue;
      }

      const validation = validateAgentToolCall(call.name, call.rawArguments);
      if (!validation.ok) {
        const deniedStatus =
          validation.errorCode === "TOOL_NOT_ALLOWLISTED" ? "denied" : "failed";
        toolCalls.push({
          toolName: call.name,
          toolTier: 0,
          status: deniedStatus,
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId}`,
          safeResultSummary: validation.errorCode,
          errorCode: validation.errorCode,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: call.name,
          content: JSON.stringify({
            status: deniedStatus,
            errorCode: validation.errorCode,
            message: validation.message,
          }),
        });
        continue;
      }

      const { toolName, tier, requiresApproval, parsedArgs } = validation.data;

      // TIER 1 & TIER 2: NEVER EXECUTE — create canonical Pending Approval proposal
      if (requiresApproval && (tier === 1 || tier === 2)) {
        const approvalTool = toolName as Extract<
          AllowedToolName,
          "save_deal" | "create_reminder" | "send_email"
        >;

        const canonicalPayload: Record<string, unknown> = {
          ...(parsedArgs as Record<string, unknown>),
          offerId: input.offerId,
        };

        // Strict recipient authority (PRD 9.4 & FR-22):
        // Untrusted offer text MUST NEVER choose or override the email recipient.
        // - Portal offer (knownBrandEmail exists): always lock to registered brand contact email.
        // - Pasted DM offer (knownBrandEmail is null): strip any model-supplied recipientEmail so
        //   the creator must explicitly provide/verify one in the approval screen before sending.
        let recipientGuardNote = "";
        if (approvalTool === "send_email") {
          const requestedRecipient =
            typeof canonicalPayload.recipientEmail === "string"
              ? canonicalPayload.recipientEmail.trim()
              : "";

          if (input.knownBrandEmail) {
            if (
              requestedRecipient.length > 0 &&
              requestedRecipient.toLowerCase() !==
                input.knownBrandEmail.toLowerCase()
            ) {
              recipientGuardNote = ";recipient_hijack_blocked=true";
            }
            canonicalPayload.recipientEmail = input.knownBrandEmail;
          } else {
            if (requestedRecipient.length > 0) {
              recipientGuardNote = ";untrusted_recipient_stripped=true";
            }
            canonicalPayload.recipientEmail = null;
          }
        }

        const payloadHash = computePayloadHash(canonicalPayload);
        const localProposalId = randomUUID();
        const idempotencyKey = `approval:${input.offerId}:${approvalTool}:${payloadHash.slice(0, 16)}`;

        proposedApprovals.push({
          localProposalId,
          toolName: approvalTool,
          toolTier: tier,
          payloadSnapshot: canonicalPayload,
          payloadHash,
          idempotencyKey,
          expiresAt: new Date(now.getTime() + APPROVAL_DEFAULT_TTL_MS),
        });

        toolCalls.push({
          toolName: approvalTool,
          toolTier: tier,
          status: "awaiting_approval",
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId};tier=${tier}`,
          safeResultSummary: `queued_for_approval;hash=${payloadHash.slice(0, 12)}${recipientGuardNote}`,
          errorCode: null,
          proposalId: localProposalId,
        });

        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: approvalTool,
          content: JSON.stringify({
            status: "awaiting_approval",
            toolTier: tier,
            payloadHash,
            message:
              "Aksi telah dimasukkan ke antrean persetujuan kreator dan TIDAK dieksekusi sebelum kreator menyetujui.",
          }),
        });
        continue;
      }

      // TIER 0: Read / Deterministic Compute strictly inside creator's scope
      if (toolName === "extract_offer") {
        const rawExtracted = parsedArgs as OfferExtractionResult;
        extractedData = {
          ...rawExtracted,
          missingFields: computeDeterministicMissingFields(rawExtracted),
        };
        toolCalls.push({
          toolName: "extract_offer",
          toolTier: 0,
          status: "succeeded",
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId}`,
          safeResultSummary: `missing_fields=${extractedData.missingFields.length};content_items=${extractedData.contentItems.length}`,
          errorCode: null,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: "extract_offer",
          content: JSON.stringify({
            status: "succeeded",
            extractedData,
          }),
        });
        continue;
      }

      if (toolName === "check_risk") {
        const opts = parsedArgs as { includeMissingFieldsCheck?: boolean };
        riskAssessment = runDeterministicRiskCheck({
          rawText: combinedRawTextForRisk,
          extractedData: opts.includeMissingFieldsCheck ? extractedData : null,
        });
        toolCalls.push({
          toolName: "check_risk",
          toolTier: 0,
          status: "succeeded",
          riskLevel: riskAssessment.riskLevel,
          safeInputSummary: `offer_id=${input.offerId};urls_inspected=${riskAssessment.urlsInspected.length}`,
          safeResultSummary: `risk_level=${riskAssessment.riskLevel};flags=${riskAssessment.flags.length}`,
          errorCode: null,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: "check_risk",
          content: JSON.stringify({
            status: "succeeded",
            riskLevel: riskAssessment.riskLevel,
            flags: riskAssessment.flags.map((f) => ({
              code: f.code,
              severity: f.severity,
              title: f.title,
              reason: f.reason,
            })),
            rulesVersion: riskAssessment.rulesVersion,
          }),
        });
        continue;
      }

      if (toolName === "calculate_price") {
        const calcInput = parsedArgs as CalculatePriceInput;
        pricingSuggestion = calculateDeterministicPrice(
          calcInput,
          input.savedRateCards,
        );
        toolCalls.push({
          toolName: "calculate_price",
          toolTier: 0,
          status: "succeeded",
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId};items=${calcInput.contentItems.length}`,
          safeResultSummary: `suggested=${pricingSuggestion.suggestedPrice};currency=${pricingSuggestion.currency};min_applied=${pricingSuggestion.minimumPriceApplied}`,
          errorCode: null,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: "calculate_price",
          content: JSON.stringify({
            status: "succeeded",
            pricingSuggestion,
          }),
        });
        continue;
      }

      if (toolName === "check_schedule") {
        const schedArgs = parsedArgs as {
          targetDate?: string | null;
          timezone?: string;
        };
        scheduleCheck = evaluateScheduleConflicts({
          requestedDate: schedArgs.targetDate ?? extractedData?.deadline ?? null,
          existingEvents: input.creatorEvents,
          timezone: schedArgs.timezone ?? DEFAULT_SCHEDULE_TIMEZONE,
          referenceNow: now,
        });
        toolCalls.push({
          toolName: "check_schedule",
          toolTier: 0,
          status: "succeeded",
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId};date=${scheduleCheck.parsedTargetDate ?? "none"}`,
          safeResultSummary: `conflict=${scheduleCheck.hasConflict};suggestions=${scheduleCheck.suggestedAvailableDates.length}`,
          errorCode: null,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: "check_schedule",
          content: JSON.stringify({
            status: "succeeded",
            scheduleCheck,
          }),
        });
        continue;
      }

      if (toolName === "draft_reply") {
        draftFromTool = parsedArgs as DraftReplyToolInput;
        toolCalls.push({
          toolName: "draft_reply",
          toolTier: 0,
          status: "succeeded",
          riskLevel: riskAssessment?.riskLevel ?? null,
          safeInputSummary: `offer_id=${input.offerId};strategy=${draftFromTool.strategy}`,
          safeResultSummary: `draft_length=${draftFromTool.replyBody.length}`,
          errorCode: null,
        });
        messages.push({
          role: "tool",
          toolCallId: call.id,
          toolName: "draft_reply",
          content: JSON.stringify({
            status: "succeeded",
            visibility: "internal_draft",
            message: "Draf balasan internal tersimpan dan belum terlihat oleh brand.",
          }),
        });
      }
    }
  }

  // Mandatory backend safety nets (deterministic — cannot be bypassed by prompt injection)
  const finalExtraction = extractedData ?? emptyExtraction();
  const finalRisk =
    riskAssessment ??
    runDeterministicRiskCheck({
      rawText: combinedRawTextForRisk,
      extractedData: finalExtraction,
    });

  if (!riskAssessment && toolCalls.length < maxToolCalls) {
    toolCalls.push({
      toolName: "check_risk",
      toolTier: 0,
      status: "succeeded",
      riskLevel: finalRisk.riskLevel,
      safeInputSummary: `offer_id=${input.offerId};urls_inspected=${finalRisk.urlsInspected.length};fallback=true`,
      safeResultSummary: `risk_level=${finalRisk.riskLevel};flags=${finalRisk.flags.length}`,
      errorCode: null,
    });
  }

  if (
    !pricingSuggestion &&
    finalRisk.riskLevel !== "high" &&
    finalExtraction.contentItems.length > 0
  ) {
    pricingSuggestion = calculateDeterministicPrice(
      {
        contentItems: finalExtraction.contentItems,
        usageRightsTier: inferUsageRightsTierFromText(finalExtraction.usageRights),
        requestedRevisions: finalExtraction.revisions ?? 0,
        offeredBudget: finalExtraction.budget.amount,
        currency: finalExtraction.budget.currency,
      },
      input.savedRateCards,
    );
  }

  if (!scheduleCheck && finalExtraction.deadline) {
    scheduleCheck = evaluateScheduleConflicts({
      requestedDate: finalExtraction.deadline,
      existingEvents: input.creatorEvents,
      timezone: DEFAULT_SCHEDULE_TIMEZONE,
      referenceNow: now,
    });
  }

  const stepsExecuted = toolCalls.map((t) => `${t.toolName}:${t.status}`);

  const fallback = buildFallbackPlanAndDraft({
    extractedData: finalExtraction,
    riskAssessment: finalRisk,
    pricingSuggestion,
    scheduleCheck,
    stepsExecuted,
  });

  const agentPlan: AgentPlanOutput = draftFromTool
    ? {
        strategy: draftFromTool.strategy,
        reasoning: draftFromTool.reasoning,
        summary: finalAssistantSummary || draftFromTool.reasoning,
        stepsExecuted,
      }
    : {
        ...fallback.plan,
        summary: finalAssistantSummary || fallback.plan.summary,
      };

  const draftReply = draftFromTool?.replyBody ?? fallback.draftReply;

  // Security guard: if risk is HIGH, strip ANY model-proposed Tier 1/2 actions
  // (save_deal, create_reminder, send_email) so indirect prompt injection in
  // either offer text or a brand negotiation reply cannot trick the agent into unsafe approvals.
  const filteredProposals =
    finalRisk.riskLevel === "high"
      ? proposedApprovals.filter(
          (p) =>
            p.toolName !== "save_deal" &&
            p.toolName !== "create_reminder" &&
            p.toolName !== "send_email",
        )
      : [...proposedApprovals];

  const appendGuaranteedProposal = (params: {
    toolName: ProposedApprovalItem["toolName"];
    toolTier: 1 | 2;
    canonicalPayload: Record<string, unknown>;
  }) => {
    if (filteredProposals.some((p) => p.toolName === params.toolName)) {
      return;
    }
    const payloadHash = computePayloadHash(params.canonicalPayload);
    const localProposalId = randomUUID();
    const idempotencyKey = `approval:${input.offerId}:${params.toolName}:${payloadHash.slice(0, 16)}`;

    filteredProposals.push({
      localProposalId,
      toolName: params.toolName,
      toolTier: params.toolTier,
      payloadSnapshot: params.canonicalPayload,
      payloadHash,
      idempotencyKey,
      expiresAt: new Date(now.getTime() + APPROVAL_DEFAULT_TTL_MS),
    });

    if (toolCalls.length < maxToolCalls) {
      toolCalls.push({
        toolName: params.toolName,
        toolTier: params.toolTier,
        status: "awaiting_approval",
        riskLevel: finalRisk.riskLevel,
        safeInputSummary: `offer_id=${input.offerId};tier=${params.toolTier}`,
        safeResultSummary: `queued_for_approval;hash=${payloadHash.slice(0, 12)}`,
        errorCode: null,
        proposalId: localProposalId,
      });
    }
  };

  // Workflow guarantee (Human-in-the-Loop):
  // 1) For non-high-risk offers with a draft reply, ensure Tier 2 send_email preview is queued.
  // 2) For accept-ready offers (clear budget, no schedule conflict, non-high-risk), also
  //    ensure Tier 1 save_deal and create_reminder (when dated) proposals exist for full 3-tier demo/HITL.
  if (finalRisk.riskLevel !== "high") {
    const brandLabel = finalExtraction.brandName ?? "Brand";

    if (draftReply.trim().length >= 10) {
      appendGuaranteedProposal({
        toolName: "send_email",
        toolTier: 2,
        canonicalPayload: {
          recipientEmail: input.knownBrandEmail ?? null,
          subject: `Balasan Tawaran Endorsement - ${brandLabel}`,
          body: draftReply,
          publishToBrandPortal: true,
          offerId: input.offerId,
        },
      });
    }

    if (
      agentPlan.strategy === "accept" &&
      finalExtraction.budget.amount !== null &&
      !scheduleCheck?.hasConflict
    ) {
      const targetDate = scheduleCheck?.parsedTargetDate ?? finalExtraction.deadline;

      appendGuaranteedProposal({
        toolName: "save_deal",
        toolTier: 1,
        canonicalPayload: {
          finalPrice: Math.round(finalExtraction.budget.amount),
          currency: finalExtraction.budget.currency,
          usageRights: finalExtraction.usageRights,
          revisions: finalExtraction.revisions ?? 2,
          publishDate: targetDate ?? null,
          deadline: finalExtraction.deadline ?? null,
          offerId: input.offerId,
        },
      });

      if (targetDate && targetDate.trim().length >= 4) {
        appendGuaranteedProposal({
          toolName: "create_reminder",
          toolTier: 1,
          canonicalPayload: {
            title: `Tenggat Endorse - ${brandLabel}`,
            remindAt: targetDate,
            eventType: "deadline",
            offerId: input.offerId,
          },
        });
      }
    }
  }

  return {
    extractedData: finalExtraction,
    riskAssessment: finalRisk,
    pricingSuggestion,
    scheduleCheck,
    agentPlan,
    draftReply,
    toolCalls,
    proposedApprovals: filteredProposals,
    toolCallCount: Math.min(toolCalls.length, maxToolCalls),
    maxToolCalls,
    provider: provider.providerName,
    model: modelUsed,
    promptVersion: AGENT_PROMPT_VERSION,
    latencyMs: totalLatencyMs,
    usage: {
      promptTokens: totalPromptTokens || undefined,
      completionTokens: totalCompletionTokens || undefined,
      totalTokens: totalTokens || undefined,
    },
    limitReached,
  };
}
