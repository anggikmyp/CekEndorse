import "server-only";
import { AppError } from "@/lib/api/response";
import { parseServerEnv } from "@/lib/env";
import { uuidParamSchema } from "@/lib/validations/offers";
import {
  runBoundedOfferAgent,
  type AgentPlanOutput,
  type AgentToolCallTrace,
} from "@/server/ai/orchestrator";
import { AGENT_PROMPT_VERSION } from "@/server/ai/prompts/agent";
import {
  createConfiguredAiProvider,
  type AiProvider,
  type AiTokenUsage,
} from "@/server/ai/provider";
import {
  redactOfferTextForAi,
  type RedactionSummary,
} from "@/server/ai/redaction";
import {
  EXTRACTION_SCHEMA_VERSION,
  type OfferExtractionResult,
} from "@/server/ai/schemas/extraction";
import {
  assertCanMutateOfferAsCreator,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  findBrandContactEmailByBrandId,
  recordFailedExtractionRun,
  saveAgentRunResult,
  type PersistedApprovalSummary,
  type SavedOfferAnalysis,
} from "@/server/repositories/analysis.repository";
import {
  findOfferById,
  findOfferMessages,
} from "@/server/repositories/offer.repository";
import {
  buildRateCardLookup,
  listRateCardsByCreator,
} from "@/server/repositories/rate-card.repository";
import { listEventsByCreator } from "@/server/repositories/schedule.repository";
import {
  enforceRateLimit,
  postgresRateLimitStore,
  type RateLimitStore,
} from "@/server/security/rate-limit";
import type { PriceCalculationResult } from "@/server/tools/calculate-price";
import type { RiskAssessmentResult } from "@/server/tools/check-risk";
import type { ScheduleCheckResult } from "@/server/tools/check-schedule";

export interface AgentServiceDependencies {
  findOfferById: typeof findOfferById;
  findOfferMessages?: typeof findOfferMessages;
  findBrandContactEmailByBrandId: typeof findBrandContactEmailByBrandId;
  listRateCardsByCreator: typeof listRateCardsByCreator;
  listEventsByCreator: typeof listEventsByCreator;
  saveAgentRunResult: typeof saveAgentRunResult;
  recordFailedExtractionRun: typeof recordFailedExtractionRun;
  getAiProvider: () => AiProvider;
  rateLimitStore: RateLimitStore;
  maxToolCalls?: number;
}

const defaultDeps: AgentServiceDependencies = {
  findOfferById,
  findOfferMessages,
  findBrandContactEmailByBrandId,
  listRateCardsByCreator,
  listEventsByCreator,
  saveAgentRunResult,
  recordFailedExtractionRun,
  getAiProvider: createConfiguredAiProvider,
  rateLimitStore: postgresRateLimitStore,
};

const AI_ANALYSIS_RATE_LIMIT = 10;
const AI_ANALYSIS_WINDOW_SECONDS = 600; // 10 minutes

export interface OfferAgentRunOutput {
  runId: string;
  analysis: SavedOfferAnalysis;
  extraction: OfferExtractionResult;
  redactionSummary: RedactionSummary;
  riskAssessment: RiskAssessmentResult;
  pricingSuggestion: PriceCalculationResult | null;
  scheduleCheck: ScheduleCheckResult | null;
  scheduleConflict: ScheduleCheckResult | null;
  agentPlan: AgentPlanOutput;
  draftReply: string;
  toolCalls: AgentToolCallTrace[];
  pendingApprovals: PersistedApprovalSummary[];
  metadata: {
    provider: string;
    model: string;
    promptVersion: string;
    schemaVersion: string;
    latencyMs: number;
    toolCallCount: number;
    maxToolCalls: number;
    limitReached: boolean;
    usage?: AiTokenUsage;
  };
}

/**
 * Full bounded AI Agent analysis workflow for an offer (FR-03, FR-04, FR-06, FR-07, FR-08, FR-15).
 *
 * Flow:
 * 1. Creator RBAC + strict ownership check
 * 2. Per-creator rate limiting
 * 3. PII redaction before sending untrusted offer text to OpenRouter/Gemini
 * 4. Loads creator-scoped rate cards & schedule events
 * 5. Runs bounded native tool-calling orchestrator (max <= 6 calls)
 * 6. Persists analysis, risk flags, internal draft, tool logs, and Tier 1/2 pending approvals
 */
export async function runOfferAgentService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  requestId?: string,
  deps: AgentServiceDependencies = defaultDeps,
): Promise<OfferAgentRunOutput> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const offer = await deps.findOfferById(parsedId.data);
  if (!offer) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanMutateOfferAsCreator(actor, offer);

  if (!offer.rawText || offer.rawText.trim().length === 0) {
    throw new AppError({
      code: "CONFLICT",
      message:
        "Teks tawaran tidak tersedia atau sudah dihapus sehingga tidak dapat dianalisis ulang.",
      status: 409,
    });
  }

  await enforceRateLimit(
    {
      key: `offer-analyze:creator:${actor.id}`,
      limit: AI_ANALYSIS_RATE_LIMIT,
      windowSeconds: AI_ANALYSIS_WINDOW_SECONDS,
    },
    deps.rateLimitStore,
  );

  const provider = deps.getAiProvider();
  const { redactedText, summary: redactionSummary } = redactOfferTextForAi(
    offer.rawText,
  );

  const [rateCardRows, creatorEvents, knownBrandEmail, offerMessages] =
    await Promise.all([
      deps.listRateCardsByCreator(actor.id),
      deps.listEventsByCreator({ creatorId: actor.id }),
      deps.findBrandContactEmailByBrandId(offer.brandId),
      deps.findOfferMessages ? deps.findOfferMessages(offer.id) : Promise.resolve([]),
    ]);

  // Include up to 5 latest brand negotiation replies (FR-21 & FR-22),
  // redacting PII and aggregating redaction counters before invoking the model.
  const brandReplies = offerMessages
    .filter((msg) => msg.senderRole === "brand")
    .slice(-5)
    .map((msg) => {
      const redactedMsg = redactOfferTextForAi(msg.body);
      redactionSummary.emailsRedacted += redactedMsg.summary.emailsRedacted;
      redactionSummary.phonesRedacted += redactedMsg.summary.phonesRedacted;
      redactionSummary.contactsRedacted += redactedMsg.summary.contactsRedacted;
      return {
        decision: msg.brandResponseDecision,
        rawBody: msg.body,
        redactedBody: redactedMsg.redactedText,
      };
    });

  const configuredMaxCalls =
    deps.maxToolCalls ?? parseServerEnv().AI_MAX_TOOL_CALLS;

  let agentResult;
  try {
    agentResult = await runBoundedOfferAgent(provider, {
      offerId: offer.id,
      creatorId: actor.id,
      rawOfferText: offer.rawText,
      redactedOfferText: redactedText,
      brandReplies,
      source: offer.source,
      sourcePlatform: offer.sourcePlatform,
      knownBrandEmail,
      savedRateCards: buildRateCardLookup(rateCardRows),
      creatorEvents,
      maxToolCalls: configuredMaxCalls,
      requestId,
    });
  } catch (error) {
    const errorCode =
      error instanceof AppError ? error.code : "AI_AGENT_EXECUTION_ERROR";
    await deps
      .recordFailedExtractionRun({
        offerId: offer.id,
        creatorId: actor.id,
        modelProvider: provider.providerName,
        modelName: provider.modelName,
        promptVersion: AGENT_PROMPT_VERSION,
        errorCode,
      })
      .catch(() => undefined);
    throw error;
  }

  const formattedPlan = `[${agentResult.agentPlan.strategy.toUpperCase()}] ${agentResult.agentPlan.reasoning}`;

  const saved = await deps.saveAgentRunResult({
    offerId: offer.id,
    creatorId: actor.id,
    extractedData: agentResult.extractedData,
    riskLevel: agentResult.riskAssessment.riskLevel,
    riskFlags: agentResult.riskAssessment.flags,
    recommendedPlan: formattedPlan,
    draftReply: agentResult.draftReply,
    toolCalls: agentResult.toolCalls,
    proposedApprovals: agentResult.proposedApprovals,
    toolCallCount: agentResult.toolCallCount,
    modelProvider: agentResult.provider,
    modelName: agentResult.model,
    promptVersion: agentResult.promptVersion,
    schemaVersion: EXTRACTION_SCHEMA_VERSION,
    currentOfferStatus: offer.status,
    currentBrandName: offer.brandName,
    currentBudgetAmount: offer.budgetAmount,
  });

  return {
    runId: saved.runId,
    analysis: saved.analysis,
    extraction: saved.analysis.extractedData,
    redactionSummary,
    riskAssessment: agentResult.riskAssessment,
    pricingSuggestion: agentResult.pricingSuggestion,
    scheduleCheck: agentResult.scheduleCheck,
    scheduleConflict: agentResult.scheduleCheck,
    agentPlan: agentResult.agentPlan,
    draftReply: agentResult.draftReply,
    toolCalls: agentResult.toolCalls,
    pendingApprovals: saved.pendingApprovals,
    metadata: {
      provider: agentResult.provider,
      model: agentResult.model,
      promptVersion: agentResult.promptVersion,
      schemaVersion: EXTRACTION_SCHEMA_VERSION,
      latencyMs: agentResult.latencyMs,
      toolCallCount: agentResult.toolCallCount,
      maxToolCalls: agentResult.maxToolCalls,
      limitReached: agentResult.limitReached,
      usage: agentResult.usage,
    },
  };
}
