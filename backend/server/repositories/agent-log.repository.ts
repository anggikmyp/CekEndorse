import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { agentRuns, agentToolCalls } from "@/server/db/schema/agent";
import { getOffset } from "@/lib/validations/pagination";

export interface ListCreatorAgentLogsInput {
  creatorId: string;
  page: number;
  limit: number;
}

export async function listCreatorAgentLogs({
  creatorId,
  page,
  limit,
}: ListCreatorAgentLogsInput) {
  const db = getDb();
  const offset = getOffset(page, limit);

  const whereClause = eq(agentRuns.creatorId, creatorId);

  const [countResult, items] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
      })
      .from(agentToolCalls)
      .innerJoin(agentRuns, eq(agentToolCalls.runId, agentRuns.id))
      .where(whereClause),

    db
      .select({
        id: agentToolCalls.id,
        runId: agentToolCalls.runId,
        offerId: agentToolCalls.offerId,
        toolName: agentToolCalls.toolName,
        toolTier: agentToolCalls.toolTier,
        status: agentToolCalls.status,
        riskLevel: agentToolCalls.riskLevel,
        errorCode: agentToolCalls.errorCode,
        createdAt: agentToolCalls.createdAt,
      })
      .from(agentToolCalls)
      .innerJoin(agentRuns, eq(agentToolCalls.runId, agentRuns.id))
      .where(whereClause)
      .orderBy(desc(agentToolCalls.createdAt))
      .limit(limit)
      .offset(offset),
  ]);

  return {
    items,
    total: countResult[0]?.total ?? 0,
  };
}