import "server-only";
import { randomUUID } from "node:crypto";
import {
  AGENT_PROMPT_VERSION,
  AGENT_SYSTEM_PROMPT,
  buildAgentInitialUserPrompt,
} from "@/server/ai/prompts/agent";
import type {
  AiConversationMessage,
  AiProvider,
  AiTokenUsage,
} from "@/server/ai/provider";
import {
  computeDeterministicMissingFields,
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
export const DEFAULT_AGENT_RUN_TIMEOUT_MS = 35_000;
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

export interface BoundedAgentRunInput {
  offerId: string;
  creatorId: string;
  rawOfferText: string;
  redactedOfferText: string;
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
      }),
    },
  ];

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
    rawText: input.rawOfferText,
  });

  // Bounded turn loop: at most maxToolCalls + 1 LLM turns
  const maxTurns = maxToolCalls + 1;
  for (let turn = 0; turn < maxTurns; turn += 1) {
    const remainingBudgetMs = timeoutMs - (Date.now() - startedWallClock);
    if (remainingBudgetMs <= 500) {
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
        timeoutMs: Math.min(remainingBudgetMs, 20_000),
        requestId: input.requestId,
      });
    } catch (error) {
      // Graceful degradation:
      // 1) If tools already ran (turn > 0), keep tool results and synthesize summary.
      // 2) If offer is already deterministically HIGH risk (phishing/injection) and
      //    upstream LLM returned empty/503 refusal, still protect the creator!
      if (turn > 0 || preCheckRisk.riskLevel === "high") {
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

        // Security check: on send_email, if offer has a known brand email from DB and
        // model did not supply one (or to preserve transparency), record recipient in payload
        if (
          approvalTool === "send_email" &&
          !canonicalPayload.recipientEmail &&
          input.knownBrandEmail
        ) {
          canonicalPayload.recipientEmail = input.knownBrandEmail;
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
          safeResultSummary: `queued_for_approval;hash=${payloadHash.slice(0, 12)}`,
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
          rawText: input.rawOfferText,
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
      rawText: input.rawOfferText,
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

  if (!pricingSuggestion && finalExtraction.contentItems.length > 0) {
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

  // Security guard: if risk is HIGH, strip any model-proposed save_deal/send_email
  // so indirect prompt injection in a phishing offer cannot trick the agent into proposing auto-reply.
  let filteredProposals =
    finalRisk.riskLevel === "high"
      ? proposedApprovals.filter(
          (p) => p.toolName !== "save_deal" && p.toolName !== "send_email",
        )
      : [...proposedApprovals];

  // Workflow guarantee (Human-in-the-Loop): for non-high-risk offers with a draft reply,
  // ensure a Tier 2 send_email preview proposal exists in the approval queue if the model
  // stopped before calling send_email (still NEVER executed until creator approves).
  if (
    finalRisk.riskLevel !== "high" &&
    draftReply.trim().length >= 10 &&
    !filteredProposals.some((p) => p.toolName === "send_email")
  ) {
    const brandLabel = finalExtraction.brandName ?? "Brand";
    const canonicalPayload: Record<string, unknown> = {
      recipientEmail: input.knownBrandEmail ?? null,
      subject: `Balasan Tawaran Endorsement - ${brandLabel}`,
      body: draftReply,
      publishToBrandPortal: true,
      offerId: input.offerId,
    };
    const payloadHash = computePayloadHash(canonicalPayload);
    const localProposalId = randomUUID();
    const idempotencyKey = `approval:${input.offerId}:send_email:${payloadHash.slice(0, 16)}`;

    filteredProposals = [
      ...filteredProposals,
      {
        localProposalId,
        toolName: "send_email",
        toolTier: 2,
        payloadSnapshot: canonicalPayload,
        payloadHash,
        idempotencyKey,
        expiresAt: new Date(now.getTime() + APPROVAL_DEFAULT_TTL_MS),
      },
    ];

    if (toolCalls.length < maxToolCalls) {
      toolCalls.push({
        toolName: "send_email",
        toolTier: 2,
        status: "awaiting_approval",
        riskLevel: finalRisk.riskLevel,
        safeInputSummary: `offer_id=${input.offerId};tier=2`,
        safeResultSummary: `queued_for_approval;hash=${payloadHash.slice(0, 12)}`,
        errorCode: null,
        proposalId: localProposalId,
      });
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
