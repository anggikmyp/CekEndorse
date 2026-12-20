import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { OfferExtractionResult } from "@/server/ai/schemas/extraction";
import { getDb } from "@/server/db/client";
import { agentRuns, agentToolCalls, offerAnalyses, offers } from "@/server/db/schema";
import { getToolPolicy } from "@/server/policies/tool-tiers";

export interface SavedOfferAnalysis {
  id: string;
  offerId: string;
  creatorId: string;
  extractedData: OfferExtractionResult;
  riskFlags: unknown[];
  recommendedPlan: string | null;
  draftReply: string | null;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  schemaVersion: string;
  createdAt: Date;
}

export async function saveExtractionAnalysisResult(params: {
  offerId: string;
  creatorId: string;
  extractedData: OfferExtractionResult;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  schemaVersion: string;
  safeSummary: string;
  currentOfferStatus: string;
  currentBrandName: string | null;
  currentBudgetAmount: number | null;
}): Promise<{ analysis: SavedOfferAnalysis; runId: string }> {
  const db = getDb();
  const extractToolPolicy = getToolPolicy("extract_offer");
  const now = new Date();

  return db.transaction(async (tx) => {
    const [run] = await tx
      .insert(agentRuns)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        status: "succeeded",
        provider: params.modelProvider,
        model: params.modelName,
        promptVersion: params.promptVersion,
        toolCallCount: 1,
        startedAt: now,
        finishedAt: now,
      })
      .returning({ id: agentRuns.id });

    if (!run) {
      throw new Error("Failed to insert agent_runs record.");
    }

    await tx.insert(agentToolCalls).values({
      runId: run.id,
      offerId: params.offerId,
      creatorId: params.creatorId,
      toolName: "extract_offer",
      toolTier: extractToolPolicy.tier,
      status: "succeeded",
      safeInputSummary: `offer_id=${params.offerId}`,
      safeResultSummary: params.safeSummary,
    });

    const [analysis] = await tx
      .insert(offerAnalyses)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        extractedData: params.extractedData,
        riskFlags: [],
        modelProvider: params.modelProvider,
        modelName: params.modelName,
        promptVersion: params.promptVersion,
        schemaVersion: params.schemaVersion,
      })
      .returning();

    if (!analysis) {
      throw new Error("Failed to insert offer_analyses record.");
    }

    const offerPatch: {
      brandName?: string;
      budgetAmount?: number;
      budgetCurrency?: string;
      status?: string;
      updatedAt: Date;
    } = {
      updatedAt: now,
    };

    if (!params.currentBrandName && params.extractedData.brandName) {
      offerPatch.brandName = params.extractedData.brandName;
    }
    if (
      params.currentBudgetAmount === null &&
      params.extractedData.budget.amount !== null
    ) {
      offerPatch.budgetAmount = Math.round(params.extractedData.budget.amount);
      offerPatch.budgetCurrency = params.extractedData.budget.currency;
    }
    if (params.currentOfferStatus === "submitted") {
      offerPatch.status = "under_review";
    }

    await tx
      .update(offers)
      .set(offerPatch)
      .where(
        and(eq(offers.id, params.offerId), eq(offers.creatorId, params.creatorId)),
      );

    return {
      runId: run.id,
      analysis: {
        id: analysis.id,
        offerId: analysis.offerId,
        creatorId: analysis.creatorId,
        extractedData: analysis.extractedData as OfferExtractionResult,
        riskFlags: Array.isArray(analysis.riskFlags) ? analysis.riskFlags : [],
        recommendedPlan: analysis.recommendedPlan,
        draftReply: analysis.draftReply,
        modelProvider: analysis.modelProvider,
        modelName: analysis.modelName,
        promptVersion: analysis.promptVersion,
        schemaVersion: analysis.schemaVersion,
        createdAt: analysis.createdAt,
      },
    };
  });
}

export async function recordFailedExtractionRun(params: {
  offerId: string;
  creatorId: string;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  errorCode: string;
}): Promise<void> {
  const db = getDb();
  const extractToolPolicy = getToolPolicy("extract_offer");
  const now = new Date();

  await db.transaction(async (tx) => {
    const [run] = await tx
      .insert(agentRuns)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        status: "failed",
        provider: params.modelProvider,
        model: params.modelName,
        promptVersion: params.promptVersion,
        toolCallCount: 1,
        errorCode: params.errorCode,
        startedAt: now,
        finishedAt: now,
      })
      .returning({ id: agentRuns.id });

    if (run) {
      await tx.insert(agentToolCalls).values({
        runId: run.id,
        offerId: params.offerId,
        creatorId: params.creatorId,
        toolName: "extract_offer",
        toolTier: extractToolPolicy.tier,
        status: "failed",
        safeInputSummary: `offer_id=${params.offerId}`,
        errorCode: params.errorCode,
      });
    }
  });
}

export async function listOfferAnalysesByOffer(
  offerId: string,
  creatorId: string,
): Promise<SavedOfferAnalysis[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(offerAnalyses)
    .where(
      and(
        eq(offerAnalyses.offerId, offerId),
        eq(offerAnalyses.creatorId, creatorId),
      ),
    )
    .orderBy(desc(offerAnalyses.createdAt));

  return rows.map((row) => ({
    id: row.id,
    offerId: row.offerId,
    creatorId: row.creatorId,
    extractedData: row.extractedData as OfferExtractionResult,
    riskFlags: Array.isArray(row.riskFlags) ? row.riskFlags : [],
    recommendedPlan: row.recommendedPlan,
    draftReply: row.draftReply,
    modelProvider: row.modelProvider,
    modelName: row.modelName,
    promptVersion: row.promptVersion,
    schemaVersion: row.schemaVersion,
    createdAt: row.createdAt,
  }));
}
