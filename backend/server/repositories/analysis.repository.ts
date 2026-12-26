import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type {
  AgentToolCallTrace,
  ProposedApprovalItem,
} from "@/server/ai/orchestrator";
import {
  EXTRACTION_SCHEMA_VERSION,
  type OfferExtractionResult,
} from "@/server/ai/schemas/extraction";
import { getDb } from "@/server/db/client";
import {
  agentRuns,
  agentToolCalls,
  approvalEvents,
  approvals,
  brandProfiles,
  messages,
  offerAnalyses,
  offers,
} from "@/server/db/schema";
import { getToolPolicy } from "@/server/policies/tool-tiers";
import type { RiskFlag } from "@/server/tools/check-risk";
import type { RiskLevel } from "@/types/domain";

export interface SavedOfferAnalysis {
  id: string;
  offerId: string;
  creatorId: string;
  extractedData: OfferExtractionResult;
  riskFlags: RiskFlag[] | unknown[];
  recommendedPlan: string | null;
  draftReply: string | null;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  schemaVersion: string;
  createdAt: Date;
}

export interface PersistedApprovalSummary {
  id: string;
  offerId: string;
  toolName: string;
  toolTier: 1 | 2;
  payloadSnapshot: Record<string, unknown>;
  payloadHash: string;
  status: string;
  idempotencyKey: string;
  expiresAt: Date;
  createdAt: Date;
}

export async function findBrandContactEmailByBrandId(
  brandId: string | null,
): Promise<string | null> {
  if (!brandId) return null;
  const db = getDb();
  const [row] = await db
    .select({ contactEmail: brandProfiles.contactEmail })
    .from(brandProfiles)
    .where(eq(brandProfiles.userId, brandId))
    .limit(1);

  return row?.contactEmail ?? null;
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

/**
 * Atomically persists a full bounded AI agent run:
 * 1. agent_runs (bounded tool_call_count <= 6, risk_level)
 * 2. approvals + append-only approval_events ('created') for Tier 1/2 proposals
 * 3. agent_tool_calls linked to approvalId where applicable
 * 4. offer_analyses (extractedData, riskFlags, recommendedPlan, draftReply)
 * 5. private internal draft message (visibility = 'internal_draft', NEVER visible to brand)
 * 6. offers summary fields + riskLevel + status transition
 */
export async function saveAgentRunResult(params: {
  offerId: string;
  creatorId: string;
  extractedData: OfferExtractionResult;
  riskLevel: RiskLevel;
  riskFlags: RiskFlag[];
  recommendedPlan: string;
  draftReply: string;
  toolCalls: readonly AgentToolCallTrace[];
  proposedApprovals: readonly ProposedApprovalItem[];
  toolCallCount: number;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  schemaVersion: string;
  currentOfferStatus: string;
  currentBrandName: string | null;
  currentBudgetAmount: number | null;
}): Promise<{
  runId: string;
  analysis: SavedOfferAnalysis;
  pendingApprovals: PersistedApprovalSummary[];
}> {
  const db = getDb();
  const now = new Date();
  const boundedCount = Math.max(0, Math.min(6, params.toolCallCount));

  return db.transaction(async (tx) => {
    const [run] = await tx
      .insert(agentRuns)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        status: "succeeded",
        riskLevel: params.riskLevel,
        provider: params.modelProvider,
        model: params.modelName,
        promptVersion: params.promptVersion,
        toolCallCount: boundedCount,
        startedAt: now,
        finishedAt: now,
      })
      .returning({ id: agentRuns.id });

    if (!run) {
      throw new Error("Failed to insert agent_runs record.");
    }

    const proposalIdToApprovalId = new Map<string, string>();
    const persistedApprovals: PersistedApprovalSummary[] = [];

    for (const proposal of params.proposedApprovals) {
      // Idempotent insert: if an identical proposal already exists, reuse it
      const existing = await tx
        .select()
        .from(approvals)
        .where(eq(approvals.idempotencyKey, proposal.idempotencyKey))
        .limit(1);

      let approvalRow = existing[0];
      if (!approvalRow) {
        const [inserted] = await tx
          .insert(approvals)
          .values({
            offerId: params.offerId,
            creatorId: params.creatorId,
            requestedBy: "agent",
            toolName: proposal.toolName,
            toolTier: proposal.toolTier,
            payloadSnapshot: proposal.payloadSnapshot,
            payloadHash: proposal.payloadHash,
            status: "awaiting_approval",
            idempotencyKey: proposal.idempotencyKey,
            expiresAt: proposal.expiresAt,
          })
          .returning();

        if (!inserted) {
          throw new Error("Failed to insert approval proposal.");
        }
        approvalRow = inserted;

        await tx.insert(approvalEvents).values({
          approvalId: approvalRow.id,
          actorId: params.creatorId,
          eventType: "created",
          payloadHash: proposal.payloadHash,
        });
      }

      proposalIdToApprovalId.set(proposal.localProposalId, approvalRow.id);
      persistedApprovals.push({
        id: approvalRow.id,
        offerId: approvalRow.offerId,
        toolName: approvalRow.toolName,
        toolTier: approvalRow.toolTier as 1 | 2,
        payloadSnapshot: approvalRow.payloadSnapshot as Record<string, unknown>,
        payloadHash: approvalRow.payloadHash,
        status: approvalRow.status,
        idempotencyKey: approvalRow.idempotencyKey,
        expiresAt: approvalRow.expiresAt,
        createdAt: approvalRow.createdAt,
      });
    }

    if (params.toolCalls.length > 0) {
      await tx.insert(agentToolCalls).values(
        params.toolCalls.map((call) => ({
          runId: run.id,
          offerId: params.offerId,
          creatorId: params.creatorId,
          approvalId: call.proposalId
            ? (proposalIdToApprovalId.get(call.proposalId) ?? null)
            : null,
          toolName: call.toolName,
          toolTier: call.toolTier,
          status: call.status,
          riskLevel: call.riskLevel ?? params.riskLevel,
          safeInputSummary: call.safeInputSummary,
          safeResultSummary: call.safeResultSummary,
          errorCode: call.errorCode,
        })),
      );
    }

    const [analysis] = await tx
      .insert(offerAnalyses)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        extractedData: params.extractedData,
        riskFlags: params.riskFlags,
        recommendedPlan: params.recommendedPlan,
        draftReply: params.draftReply,
        modelProvider: params.modelProvider,
        modelName: params.modelName,
        promptVersion: params.promptVersion,
        schemaVersion: params.schemaVersion,
      })
      .returning();

    if (!analysis) {
      throw new Error("Failed to insert offer_analyses record.");
    }

    if (params.draftReply.trim().length > 0) {
      await tx.insert(messages).values({
        offerId: params.offerId,
        senderId: params.creatorId,
        senderRole: "creator",
        body: params.draftReply,
        visibility: "internal_draft",
      });
    }

    const offerPatch: {
      brandName?: string;
      budgetAmount?: number;
      budgetCurrency?: string;
      riskLevel: RiskLevel;
      status?: string;
      updatedAt: Date;
    } = {
      riskLevel: params.riskLevel,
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
      pendingApprovals: persistedApprovals,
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

export async function updateLatestOfferExtraction(params: {
  offerId: string;
  creatorId: string;
  extractedData: OfferExtractionResult;
  syncBrandName?: boolean;
  syncBudget?: boolean;
}): Promise<SavedOfferAnalysis> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(offerAnalyses)
      .where(
        and(
          eq(offerAnalyses.offerId, params.offerId),
          eq(offerAnalyses.creatorId, params.creatorId),
        ),
      )
      .orderBy(desc(offerAnalyses.createdAt))
      .limit(1);

    let savedRow: typeof offerAnalyses.$inferSelect | undefined;
    if (existing) {
      const [updated] = await tx
        .update(offerAnalyses)
        .set({ extractedData: params.extractedData })
        .where(
          and(
            eq(offerAnalyses.id, existing.id),
            eq(offerAnalyses.creatorId, params.creatorId),
          ),
        )
        .returning();
      savedRow = updated;
    } else {
      const [inserted] = await tx
        .insert(offerAnalyses)
        .values({
          offerId: params.offerId,
          creatorId: params.creatorId,
          extractedData: params.extractedData,
          riskFlags: [],
          modelProvider: "manual",
          modelName: "creator_correction",
          promptVersion: "manual-v1",
          schemaVersion: EXTRACTION_SCHEMA_VERSION,
        })
        .returning();
      savedRow = inserted;
    }

    if (!savedRow) {
      throw new Error("Failed to save corrected offer extraction.");
    }

    if (params.syncBrandName || params.syncBudget) {
      const offerPatch: {
        brandName?: string | null;
        budgetAmount?: number | null;
        budgetCurrency?: string;
        updatedAt: Date;
      } = {
        updatedAt: now,
      };

      if (params.syncBrandName) {
        offerPatch.brandName = params.extractedData.brandName;
      }
      if (params.syncBudget) {
        offerPatch.budgetAmount =
          params.extractedData.budget.amount === null
            ? null
            : Math.round(params.extractedData.budget.amount);
        offerPatch.budgetCurrency = params.extractedData.budget.currency;
      }

      await tx
        .update(offers)
        .set(offerPatch)
        .where(
          and(
            eq(offers.id, params.offerId),
            eq(offers.creatorId, params.creatorId),
          ),
        );
    }

    return {
      id: savedRow.id,
      offerId: savedRow.offerId,
      creatorId: savedRow.creatorId,
      extractedData: savedRow.extractedData as OfferExtractionResult,
      riskFlags: Array.isArray(savedRow.riskFlags) ? savedRow.riskFlags : [],
      recommendedPlan: savedRow.recommendedPlan,
      draftReply: savedRow.draftReply,
      modelProvider: savedRow.modelProvider,
      modelName: savedRow.modelName,
      promptVersion: savedRow.promptVersion,
      schemaVersion: savedRow.schemaVersion,
      createdAt: savedRow.createdAt,
    };
  });
}
