import "server-only";
import { and, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import type {
  CreateReminderToolInput,
  SaveDealToolInput,
} from "@/server/ai/tool-registry";
import { getDb } from "@/server/db/client";
import {
  agentToolCalls,
  approvalEvents,
  approvals,
  auditLogs,
  deals,
  events,
  messages,
  offers,
  scheduledJobs,
} from "@/server/db/schema";
import { parseScheduleDateString } from "@/server/tools/check-schedule";
import type { ApprovalStatus } from "@/types/domain";

export interface ApprovalRecord {
  id: string;
  offerId: string;
  creatorId: string;
  requestedBy: string;
  toolName: string;
  toolTier: 1 | 2;
  payloadSnapshot: Record<string, unknown>;
  payloadHash: string;
  status: ApprovalStatus;
  idempotencyKey: string;
  expiresAt: Date;
  approvedAt: Date | null;
  executedAt: Date | null;
  executionRef: string | null;
  errorCode: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApprovalEventRecord {
  id: string;
  approvalId: string;
  actorId: string | null;
  eventType: string;
  payloadHash: string;
  createdAt: Date;
}

function mapApprovalRow(row: typeof approvals.$inferSelect): ApprovalRecord {
  return {
    id: row.id,
    offerId: row.offerId,
    creatorId: row.creatorId,
    requestedBy: row.requestedBy,
    toolName: row.toolName,
    toolTier: row.toolTier as 1 | 2,
    payloadSnapshot: (row.payloadSnapshot ?? {}) as Record<string, unknown>,
    payloadHash: row.payloadHash,
    status: row.status as ApprovalStatus,
    idempotencyKey: row.idempotencyKey,
    expiresAt: row.expiresAt,
    approvedAt: row.approvedAt,
    executedAt: row.executedAt,
    executionRef: row.executionRef,
    errorCode: row.errorCode,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listApprovalsByCreator(params: {
  creatorId: string;
  status?: ApprovalStatus;
  offerId?: string;
  page: number;
  limit: number;
}): Promise<{ items: ApprovalRecord[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const conditions = [eq(approvals.creatorId, params.creatorId)];
  if (params.status) {
    conditions.push(eq(approvals.status, params.status));
  }
  if (params.offerId) {
    conditions.push(eq(approvals.offerId, params.offerId));
  }

  const whereClause = and(...conditions);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(approvals)
    .where(whereClause);

  const rows = await db
    .select()
    .from(approvals)
    .where(whereClause)
    .orderBy(desc(approvals.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map(mapApprovalRow),
    total: countRow?.count ?? 0,
  };
}

export async function findApprovalById(
  approvalId: string,
): Promise<ApprovalRecord | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(approvals)
    .where(eq(approvals.id, approvalId))
    .limit(1);

  return row ? mapApprovalRow(row) : null;
}

export async function listApprovalEventsByApprovalId(
  approvalId: string,
): Promise<ApprovalEventRecord[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(approvalEvents)
    .where(eq(approvalEvents.approvalId, approvalId))
    .orderBy(desc(approvalEvents.createdAt));

  return rows;
}

/**
 * Edits approval payload, computes a new payloadHash, and ALWAYS invalidates
 * any previous approval back to `awaiting_approval` (FR-09, Phase B7.2).
 */
export async function updateApprovalPayloadAndInvalidate(params: {
  approvalId: string;
  creatorId: string;
  payloadSnapshot: Record<string, unknown>;
  newPayloadHash: string;
  requestId?: string;
}): Promise<ApprovalRecord | null> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        payloadSnapshot: params.payloadSnapshot,
        payloadHash: params.newPayloadHash,
        status: "awaiting_approval",
        approvedAt: null,
        errorCode: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          inArray(approvals.status, ["awaiting_approval", "approved", "failed"]),
        ),
      )
      .returning();

    if (!updated) return null;

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: "edited",
      payloadHash: params.newPayloadHash,
    });

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: "approval.edited",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: { toolName: updated.toolName },
    });

    return mapApprovalRow(updated);
  });
}

export async function markApprovalExpiredRecord(params: {
  approvalId: string;
  creatorId: string;
  payloadHash: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({ status: "expired", updatedAt: new Date() })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          inArray(approvals.status, ["awaiting_approval", "approved"]),
        ),
      )
      .returning({ id: approvals.id });

    if (updated) {
      await tx.insert(approvalEvents).values({
        approvalId: updated.id,
        actorId: params.creatorId,
        eventType: "expired",
        payloadHash: params.payloadHash,
      });
    }
  });
}

export async function approveApprovalRecord(params: {
  approvalId: string;
  creatorId: string;
  expectedPayloadHash: string;
  requestId?: string;
}): Promise<ApprovalRecord | null> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        status: "approved",
        approvedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          eq(approvals.status, "awaiting_approval"),
          eq(approvals.payloadHash, params.expectedPayloadHash),
          gt(approvals.expiresAt, now),
        ),
      )
      .returning();

    if (!updated) return null;

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: "approved",
      payloadHash: updated.payloadHash,
    });

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: "approval.approved",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: { toolName: updated.toolName, toolTier: updated.toolTier },
    });

    return mapApprovalRow(updated);
  });
}

export async function rejectApprovalRecord(params: {
  approvalId: string;
  creatorId: string;
  requestId?: string;
}): Promise<ApprovalRecord | null> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        status: "rejected",
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          inArray(approvals.status, ["awaiting_approval", "approved"]),
        ),
      )
      .returning();

    if (!updated) return null;

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: "rejected",
      payloadHash: updated.payloadHash,
    });

    await tx
      .update(agentToolCalls)
      .set({ status: "denied", errorCode: "REJECTED_BY_CREATOR" })
      .where(eq(agentToolCalls.approvalId, updated.id));

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: "approval.rejected",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: { toolName: updated.toolName },
    });

    return mapApprovalRow(updated);
  });
}

/**
 * Atomically transitions an approval from `approved` -> `executing` (Phase B7.3).
 * Prevents double execution on concurrent double-clicks or replays.
 */
export async function claimApprovalForExecution(params: {
  approvalId: string;
  creatorId: string;
  expectedPayloadHash: string;
  now?: Date;
}): Promise<ApprovalRecord | null> {
  const db = getDb();
  const now = params.now ?? new Date();

  return db.transaction(async (tx) => {
    const [claimed] = await tx
      .update(approvals)
      .set({
        status: "executing",
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          eq(approvals.status, "approved"),
          eq(approvals.payloadHash, params.expectedPayloadHash),
          gt(approvals.expiresAt, now),
        ),
      )
      .returning();

    if (!claimed) return null;

    await tx.insert(approvalEvents).values({
      approvalId: claimed.id,
      actorId: params.creatorId,
      eventType: "execution_started",
      payloadHash: claimed.payloadHash,
    });

    return mapApprovalRow(claimed);
  });
}

export async function markApprovalExecutionSucceeded(params: {
  approvalId: string;
  creatorId: string;
  payloadHash: string;
  executionRef: string;
  requestId?: string;
}): Promise<ApprovalRecord> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        status: "succeeded",
        executedAt: now,
        executionRef: params.executionRef,
        errorCode: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error("Approval not found when marking execution succeeded.");
    }

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: "execution_succeeded",
      payloadHash: params.payloadHash,
    });

    await tx
      .update(agentToolCalls)
      .set({
        status: "succeeded",
        safeResultSummary: `executed:${params.executionRef}`,
        errorCode: null,
      })
      .where(eq(agentToolCalls.approvalId, updated.id));

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: `approval.executed.${updated.toolName}`,
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: {
        toolName: updated.toolName,
        toolTier: updated.toolTier,
        executionRef: params.executionRef,
      },
    });

    return mapApprovalRow(updated);
  });
}

export async function markApprovalExecutionFailed(params: {
  approvalId: string;
  creatorId: string;
  payloadHash: string;
  errorCode: string;
  requestId?: string;
}): Promise<void> {
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        status: "failed",
        errorCode: params.errorCode,
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
        ),
      )
      .returning({ id: approvals.id, toolName: approvals.toolName });

    if (!updated) return;

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: "execution_failed",
      payloadHash: params.payloadHash,
    });

    await tx
      .update(agentToolCalls)
      .set({ status: "failed", errorCode: params.errorCode })
      .where(eq(agentToolCalls.approvalId, updated.id));

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: `approval.execution_failed.${updated.toolName}`,
      outcome: "failed",
      requestId: params.requestId ?? null,
      metadata: { errorCode: params.errorCode },
    });
  });
}

function parseOptionalTimestamp(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const parsedDirect = new Date(raw);
  if (!Number.isNaN(parsedDirect.getTime())) {
    return parsedDirect;
  }
  const ymd = parseScheduleDateString(raw);
  if (!ymd) return null;
  return new Date(`${ymd}T09:00:00+07:00`);
}

/**
 * Side-effect persistence for approved Tier 1 `save_deal` tool.
 */
export async function persistApprovedDeal(params: {
  offerId: string;
  creatorId: string;
  brandId: string | null;
  payload: SaveDealToolInput;
}): Promise<{ dealId: string }> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const publishDate = parseOptionalTimestamp(params.payload.publishDate);
    const deadline = parseOptionalTimestamp(params.payload.deadline);

    const [savedDeal] = await tx
      .insert(deals)
      .values({
        offerId: params.offerId,
        creatorId: params.creatorId,
        brandId: params.brandId,
        finalPrice: Math.round(params.payload.finalPrice),
        currency: params.payload.currency,
        usageRights: params.payload.usageRights,
        revisions: params.payload.revisions,
        publishDate,
        deadline,
        status: "accepted",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [deals.offerId],
        set: {
          finalPrice: Math.round(params.payload.finalPrice),
          currency: params.payload.currency,
          usageRights: params.payload.usageRights,
          revisions: params.payload.revisions,
          publishDate,
          deadline,
          status: "accepted",
          updatedAt: now,
        },
      })
      .returning({ id: deals.id });

    if (!savedDeal) {
      throw new Error("Failed to persist approved deal.");
    }

    await tx
      .update(offers)
      .set({ status: "accepted", updatedAt: now })
      .where(
        and(eq(offers.id, params.offerId), eq(offers.creatorId, params.creatorId)),
      );

    return { dealId: savedDeal.id };
  });
}

/**
 * Side-effect persistence for approved Tier 1 `create_reminder` tool.
 * Creates both calendar event and durable PostgreSQL scheduled job (idempotent).
 */
export async function persistApprovedReminder(params: {
  offerId: string;
  creatorId: string;
  approvalId: string;
  payload: CreateReminderToolInput;
}): Promise<{ eventId: string; jobId: string }> {
  const db = getDb();
  const remindAt =
    parseOptionalTimestamp(params.payload.remindAt) ??
    new Date(Date.now() + 24 * 60 * 60 * 1000);

  return db.transaction(async (tx) => {
    const [existingDeal] = await tx
      .select({ id: deals.id })
      .from(deals)
      .where(eq(deals.offerId, params.offerId))
      .limit(1);

    const [eventRow] = await tx
      .insert(events)
      .values({
        creatorId: params.creatorId,
        dealId: existingDeal?.id ?? null,
        title: params.payload.title,
        eventType: params.payload.eventType,
        startsAt: remindAt,
      })
      .returning({ id: events.id });

    if (!eventRow) {
      throw new Error("Failed to insert approved reminder event.");
    }

    const jobIdempotencyKey = `reminder-job:${params.approvalId}`;
    const [jobRow] = await tx
      .insert(scheduledJobs)
      .values({
        creatorId: params.creatorId,
        jobType: "send_reminder",
        payload: {
          offerId: params.offerId,
          eventId: eventRow.id,
          title: params.payload.title,
        },
        runAt: remindAt,
        status: "pending",
        idempotencyKey: jobIdempotencyKey,
      })
      .onConflictDoNothing()
      .returning({ id: scheduledJobs.id });

    return {
      eventId: eventRow.id,
      jobId: jobRow?.id ?? jobIdempotencyKey,
    };
  });
}

/**
 * Side-effect persistence for approved Tier 2 `send_email` / brand portal reply (FR-10, FR-20).
 * Only approved replies become `brand_visible`.
 */
export async function persistApprovedBrandReply(params: {
  offerId: string;
  creatorId: string;
  approvalId: string;
  body: string;
}): Promise<{ messageId: string }> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [msg] = await tx
      .insert(messages)
      .values({
        offerId: params.offerId,
        senderId: params.creatorId,
        senderRole: "creator",
        body: params.body,
        visibility: "brand_visible",
        approvedApprovalId: params.approvalId,
      })
      .returning({ id: messages.id });

    if (!msg) {
      throw new Error("Failed to insert approved brand-visible reply message.");
    }

    await tx
      .update(offers)
      .set({ status: "replied", updatedAt: now })
      .where(
        and(eq(offers.id, params.offerId), eq(offers.creatorId, params.creatorId)),
      );

    return { messageId: msg.id };
  });
}
