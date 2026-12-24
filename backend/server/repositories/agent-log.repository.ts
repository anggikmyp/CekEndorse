import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import { getDb } from "@/server/db/client";
import { agentRuns, agentToolCalls } from "@/server/db/schema";
import type { RiskLevel, ToolTier } from "@/types/domain";

export interface CreatorAgentLogItem {
  id: string;
  runId: string;
  offerId: string;
  approvalId: string | null;
  toolName: string;
  toolTier: ToolTier;
  status: string;
  riskLevel: RiskLevel | null;
  safeInputSummary: string | null;
  safeResultSummary: string | null;
  errorCode: string | null;
  createdAt: Date;
}

export interface CreatorAgentRunItem {
  id: string;
  offerId: string;
  status: string;
  riskLevel: RiskLevel | null;
  provider: string;
  model: string;
  promptVersion: string;
  toolCallCount: number;
  errorCode: string | null;
  startedAt: Date;
  finishedAt: Date | null;
}

/**
 * Lists creator-scoped agent tool call logs (FR-13, Phase B10.1).
 * Strictly scoped to creatorId; Brand and Admin cannot access this repository.
 */
export async function listCreatorAgentLogs(params: {
  creatorId: string;
  offerId?: string;
  page: number;
  limit: number;
}): Promise<{
  items: CreatorAgentLogItem[];
  runs: CreatorAgentRunItem[];
  total: number;
}> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const toolWhere = params.offerId
    ? and(
        eq(agentToolCalls.creatorId, params.creatorId),
        eq(agentToolCalls.offerId, params.offerId),
      )
    : eq(agentToolCalls.creatorId, params.creatorId);

  const runWhere = params.offerId
    ? and(
        eq(agentRuns.creatorId, params.creatorId),
        eq(agentRuns.offerId, params.offerId),
      )
    : eq(agentRuns.creatorId, params.creatorId);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(agentToolCalls)
    .where(toolWhere);

  const [rows, runRows] = await Promise.all([
    db
      .select()
      .from(agentToolCalls)
      .where(toolWhere)
      .orderBy(desc(agentToolCalls.createdAt))
      .limit(params.limit)
      .offset(offset),
    db
      .select()
      .from(agentRuns)
      .where(runWhere)
      .orderBy(desc(agentRuns.startedAt))
      .limit(20),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      runId: row.runId,
      offerId: row.offerId,
      approvalId: row.approvalId,
      toolName: row.toolName,
      toolTier: row.toolTier as ToolTier,
      status: row.status,
      riskLevel: row.riskLevel as RiskLevel | null,
      safeInputSummary: row.safeInputSummary,
      safeResultSummary: row.safeResultSummary,
      errorCode: row.errorCode,
      createdAt: row.createdAt,
    })),
    runs: runRows.map((run) => ({
      id: run.id,
      offerId: run.offerId,
      status: run.status,
      riskLevel: run.riskLevel as RiskLevel | null,
      provider: run.provider,
      model: run.model,
      promptVersion: run.promptVersion,
      toolCallCount: run.toolCallCount,
      errorCode: run.errorCode,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
    })),
    total: countRow?.count ?? 0,
  };
}
