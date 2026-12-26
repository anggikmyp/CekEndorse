import "server-only";
import { AppError } from "@/lib/api/response";
import {
  updateOfferExtractionSchema,
  uuidParamSchema,
} from "@/lib/validations/offers";
import {
  buildExtractionCorrectionPrompt,
  buildExtractionUserPrompt,
  EXTRACTION_PROMPT_VERSION,
  EXTRACTION_SYSTEM_PROMPT,
} from "@/server/ai/prompts/extraction";
import {
  createConfiguredAiProvider,
  type AiProvider,
} from "@/server/ai/provider";
import {
  redactOfferTextForAi,
  type RedactionSummary,
} from "@/server/ai/redaction";
import {
  computeDeterministicMissingFields,
  EXTRACTION_SCHEMA_VERSION,
  validateAndNormalizeExtraction,
  type OfferExtractionResult,
} from "@/server/ai/schemas/extraction";
import {
  assertCanMutateOfferAsCreator,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  listOfferAnalysesByOffer,
  recordFailedExtractionRun,
  saveExtractionAnalysisResult,
  updateLatestOfferExtraction,
  type SavedOfferAnalysis,
} from "@/server/repositories/analysis.repository";
import { findOfferById } from "@/server/repositories/offer.repository";
import {
  enforceRateLimit,
  postgresRateLimitStore,
  type RateLimitStore,
} from "@/server/security/rate-limit";
import type { RiskLevel } from "@/types/domain";

export interface ExtractionServiceDependencies {
  findOfferById: typeof findOfferById;
  saveExtractionAnalysisResult: typeof saveExtractionAnalysisResult;
  recordFailedExtractionRun: typeof recordFailedExtractionRun;
  listOfferAnalysesByOffer: typeof listOfferAnalysesByOffer;
  updateLatestOfferExtraction?: typeof updateLatestOfferExtraction;
  getAiProvider: () => AiProvider;
  rateLimitStore: RateLimitStore;
}

const defaultDeps: ExtractionServiceDependencies = {
  findOfferById,
  saveExtractionAnalysisResult,
  recordFailedExtractionRun,
  listOfferAnalysesByOffer,
  updateLatestOfferExtraction,
  getAiProvider: createConfiguredAiProvider,
  rateLimitStore: postgresRateLimitStore,
};

const AI_ANALYSIS_RATE_LIMIT = 10;
const AI_ANALYSIS_WINDOW_SECONDS = 600; // 10 minutes

export interface OfferExtractionRunOutput {
  runId: string;
  analysis: SavedOfferAnalysis;
  redactionSummary: RedactionSummary;
  metadata: {
    provider: string;
    model: string;
    promptVersion: string;
    schemaVersion: string;
    latencyMs: number;
    retriedForValidation: boolean;
  };
}

/**
 * Extracts structured offer fields using the configured AI provider behind:
 * 1. Creator RBAC + ownership verification
 * 2. Per-creator rate limiting
 * 3. PII redaction before leaving our server (FR-15)
 * 4. Strict system vs untrusted-data prompt boundary (FR-22)
 * 5. Zod schema validation with at most 1 constrained correction retry (Architecture 7.3)
 */
export async function runOfferExtractionService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  requestId?: string,
  deps: ExtractionServiceDependencies = defaultDeps,
): Promise<OfferExtractionRunOutput> {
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
        "Teks tawaran tidak tersedia atau sudah dihapus sehingga tidak dapat diekstrak ulang.",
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

  let totalLatencyMs = 0;
  let retriedForValidation = false;
  let validatedExtraction: OfferExtractionResult | null = null;
  let modelUsed = provider.modelName;

  try {
    const firstResponse = await provider.complete({
      systemPrompt: EXTRACTION_SYSTEM_PROMPT,
      userPrompt: buildExtractionUserPrompt(redactedText),
      jsonMode: true,
      temperature: 0,
      maxOutputTokens: 900,
      requestId,
    });
    totalLatencyMs += firstResponse.latencyMs;
    modelUsed = firstResponse.model;

    const firstValidation = validateAndNormalizeExtraction(firstResponse.content);
    if (firstValidation.success) {
      validatedExtraction = firstValidation.data;
    } else {
      retriedForValidation = true;
      const correctionResponse = await provider.complete({
        systemPrompt: EXTRACTION_SYSTEM_PROMPT,
        userPrompt: buildExtractionCorrectionPrompt(
          redactedText,
          firstValidation.errorSummary,
        ),
        jsonMode: true,
        temperature: 0,
        maxOutputTokens: 900,
        requestId,
      });
      totalLatencyMs += correctionResponse.latencyMs;
      modelUsed = correctionResponse.model;

      const secondValidation = validateAndNormalizeExtraction(
        correctionResponse.content,
      );
      if (secondValidation.success) {
        validatedExtraction = secondValidation.data;
      } else {
        await deps
          .recordFailedExtractionRun({
            offerId: offer.id,
            creatorId: actor.id,
            modelProvider: provider.providerName,
            modelName: modelUsed,
            promptVersion: EXTRACTION_PROMPT_VERSION,
            errorCode: "AI_SCHEMA_VALIDATION_FAILED",
          })
          .catch(() => undefined);

        throw new AppError({
          code: "SERVICE_UNAVAILABLE",
          message:
            "Keluaran model AI tidak sesuai format yang diharapkan. Silakan coba lagi atau isi koreksi secara manual.",
          status: 503,
        });
      }
    }
  } catch (error) {
    if (
      error instanceof AppError &&
      error.code === "SERVICE_UNAVAILABLE" &&
      error.message.includes("format yang diharapkan")
    ) {
      throw error;
    }

    const errorCode =
      error instanceof AppError ? error.code : "AI_PROVIDER_ERROR";

    await deps
      .recordFailedExtractionRun({
        offerId: offer.id,
        creatorId: actor.id,
        modelProvider: provider.providerName,
        modelName: modelUsed,
        promptVersion: EXTRACTION_PROMPT_VERSION,
        errorCode,
      })
      .catch(() => undefined);

    throw error;
  }

  const safeSummary = `missing_fields=${validatedExtraction.missingFields.length};content_items=${validatedExtraction.contentItems.length};emails_redacted=${redactionSummary.emailsRedacted};phones_redacted=${redactionSummary.phonesRedacted}`;

  const saved = await deps.saveExtractionAnalysisResult({
    offerId: offer.id,
    creatorId: actor.id,
    extractedData: validatedExtraction,
    modelProvider: provider.providerName,
    modelName: modelUsed,
    promptVersion: EXTRACTION_PROMPT_VERSION,
    schemaVersion: EXTRACTION_SCHEMA_VERSION,
    safeSummary,
    currentOfferStatus: offer.status,
    currentBrandName: offer.brandName,
    currentBudgetAmount: offer.budgetAmount,
  });

  return {
    runId: saved.runId,
    analysis: saved.analysis,
    redactionSummary,
    metadata: {
      provider: provider.providerName,
      model: modelUsed,
      promptVersion: EXTRACTION_PROMPT_VERSION,
      schemaVersion: EXTRACTION_SCHEMA_VERSION,
      latencyMs: totalLatencyMs,
      retriedForValidation,
    },
  };
}

function deriveRiskLevelFromFlags(flags: unknown[]): RiskLevel {
  let hasMedium = false;
  for (const flag of flags) {
    if (typeof flag !== "object" || flag === null) continue;
    const record = flag as Record<string, unknown>;
    const level = record.severity ?? record.level;
    if (level === "high") return "high";
    if (level === "medium") hasMedium = true;
  }
  return hasMedium ? "medium" : "low";
}

export async function getOfferAnalysesService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  deps: ExtractionServiceDependencies = defaultDeps,
): Promise<{
  latest: SavedOfferAnalysis | null;
  history: SavedOfferAnalysis[];
  extraction: OfferExtractionResult | null;
  riskAssessment: {
    riskLevel: RiskLevel;
    flags: unknown[];
  } | null;
}> {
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

  const history = await deps.listOfferAnalysesByOffer(offer.id, actor.id);
  const latest = history[0] ?? null;
  return {
    latest,
    history,
    extraction: latest ? latest.extractedData : null,
    riskAssessment: latest
      ? {
          riskLevel:
            (offer.riskLevel as RiskLevel | null) ??
            deriveRiskLevelFromFlags(latest.riskFlags),
          flags: latest.riskFlags,
        }
      : null,
  };
}

export async function updateOfferExtractionCorrectionsService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  rawInput: unknown,
  deps: ExtractionServiceDependencies = defaultDeps,
): Promise<{
  analysis: SavedOfferAnalysis;
  extraction: OfferExtractionResult;
  riskAssessment: {
    riskLevel: RiskLevel;
    flags: unknown[];
  };
}> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const parsedBody = updateOfferExtractionSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data koreksi ekstraksi tidak valid.",
      status: 400,
      details: { fieldErrors: parsedBody.error.flatten().fieldErrors },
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

  const history = await deps.listOfferAnalysesByOffer(offer.id, actor.id);
  const latest = history[0] ?? null;
  const patch = parsedBody.data;

  const base: Omit<OfferExtractionResult, "missingFields"> = latest
    ? {
        brandName: latest.extractedData.brandName,
        contentItems: latest.extractedData.contentItems,
        budget: latest.extractedData.budget,
        deadline: latest.extractedData.deadline,
        usageRights: latest.extractedData.usageRights,
        revisions: latest.extractedData.revisions,
        paymentTerms: latest.extractedData.paymentTerms,
      }
    : {
        brandName: offer.brandName,
        contentItems: [],
        budget: {
          amount: offer.budgetAmount,
          currency: offer.budgetCurrency,
        },
        deadline: null,
        usageRights: null,
        revisions: null,
        paymentTerms: null,
      };

  const nextBudget =
    patch.budget !== undefined
      ? {
          amount: patch.budget.amount,
          currency: patch.budget.currency ?? base.budget.currency,
        }
      : patch.budgetAmount !== undefined
        ? {
            amount: patch.budgetAmount,
            currency: base.budget.currency,
          }
        : base.budget;

  const mergedWithoutMissing: Omit<OfferExtractionResult, "missingFields"> = {
    brandName: patch.brandName !== undefined ? patch.brandName : base.brandName,
    contentItems:
      patch.contentItems !== undefined ? patch.contentItems : base.contentItems,
    budget: nextBudget,
    deadline: patch.deadline !== undefined ? patch.deadline : base.deadline,
    usageRights:
      patch.usageRights !== undefined ? patch.usageRights : base.usageRights,
    revisions: patch.revisions !== undefined ? patch.revisions : base.revisions,
    paymentTerms:
      patch.paymentTerms !== undefined ? patch.paymentTerms : base.paymentTerms,
  };

  const nextExtraction: OfferExtractionResult = {
    ...mergedWithoutMissing,
    missingFields: computeDeterministicMissingFields(mergedWithoutMissing),
  };

  const persistExtraction =
    deps.updateLatestOfferExtraction ?? updateLatestOfferExtraction;
  const updated = await persistExtraction({
    offerId: offer.id,
    creatorId: actor.id,
    extractedData: nextExtraction,
    syncBrandName: patch.brandName !== undefined,
    syncBudget: patch.budget !== undefined || patch.budgetAmount !== undefined,
  });

  return {
    analysis: updated,
    extraction: updated.extractedData,
    riskAssessment: {
      riskLevel:
        (offer.riskLevel as RiskLevel | null) ??
        deriveRiskLevelFromFlags(updated.riskFlags),
      flags: updated.riskFlags,
    },
  };
}
