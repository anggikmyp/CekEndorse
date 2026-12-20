import "server-only";
import { desc, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import { getDb } from "@/server/db/client";
import { agentToolCalls, profiles } from "@/server/db/schema";

/**
 * Fields that MUST NEVER appear in any Admin response or query projection
 * (Architecture Sections 18.2, 18.5, 19.3 & Backend Workflow B1.3).
 */
export const FORBIDDEN_ADMIN_PRIVATE_FIELDS = [
  "rawText",
  "raw_text",
  "body",
  "draftReply",
  "draft_reply",
  "baseRate",
  "base_rate",
  "minimumPrice",
  "minimum_price",
  "payloadSnapshot",
  "payload_snapshot",
  "extractedData",
  "extracted_data",
  "recommendedPlan",
  "recommended_plan",
  "safeInputSummary",
  "safe_input_summary",
  "safeResultSummary",
  "safe_result_summary",
] as const;

export interface AdminAccountMetadataRow {
  accountId: string;
  role: string;
  accountStatus: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminAgentLogMetadataRow {
  eventId: string;
  runId: string;
  toolName: string;
  toolTier: number;
  toolStatus: string;
  riskLevel: string | null;
  errorCode: string | null;
  eventTimestamp: Date;
}

/**
 * Pure projection helper ensuring Admin account listing NEVER leaks private fields.
 */
export function projectAdminAccountMetadata(
  row: Record<string, unknown>,
): AdminAccountMetadataRow {
  return {
    accountId: String(row.accountId ?? row.id),
    role: String(row.role),
    accountStatus: String(row.accountStatus ?? row.status),
    isDemo: Boolean(row.isDemo),
    createdAt: row.createdAt as Date,
    updatedAt: row.updatedAt as Date,
  };
}

/**
 * Pure projection helper ensuring Admin agent log listing NEVER leaks private content.
 */
export function projectAdminAgentLogMetadata(
  row: Record<string, unknown>,
): AdminAgentLogMetadataRow {
  return {
    eventId: String(row.eventId ?? row.id),
    runId: String(row.runId),
    toolName: String(row.toolName),
    toolTier: Number(row.toolTier),
    toolStatus: String(row.toolStatus ?? row.status),
    riskLevel: (row.riskLevel as string | null) ?? null,
    errorCode: (row.errorCode as string | null) ?? null,
    eventTimestamp: (row.eventTimestamp ?? row.createdAt) as Date,
  };
}

/**
 * Explicit column-whitelisted query for Admin account metadata (NEVER `SELECT *`).
 */
export async function listAdminAccountMetadata(params: {
  page: number;
  limit: number;
}): Promise<{ items: AdminAccountMetadataRow[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(profiles);

  const rows = await db
    .select({
      accountId: profiles.id,
      role: profiles.role,
      accountStatus: profiles.status,
      isDemo: profiles.isDemo,
      createdAt: profiles.createdAt,
      updatedAt: profiles.updatedAt,
    })
    .from(profiles)
    .orderBy(desc(profiles.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((row) => projectAdminAccountMetadata(row)),
    total: countRow?.count ?? 0,
  };
}

/**
 * Explicit column-whitelisted query for Admin cross-user agent metadata (NEVER `SELECT *`).
 */
export async function listAdminAgentLogMetadata(params: {
  page: number;
  limit: number;
}): Promise<{ items: AdminAgentLogMetadataRow[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(agentToolCalls);

  const rows = await db
    .select({
      eventId: agentToolCalls.id,
      runId: agentToolCalls.runId,
      toolName: agentToolCalls.toolName,
      toolTier: agentToolCalls.toolTier,
      toolStatus: agentToolCalls.status,
      riskLevel: agentToolCalls.riskLevel,
      errorCode: agentToolCalls.errorCode,
      eventTimestamp: agentToolCalls.createdAt,
    })
    .from(agentToolCalls)
    .orderBy(desc(agentToolCalls.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((row) => projectAdminAgentLogMetadata(row)),
    total: countRow?.count ?? 0,
  };
}
