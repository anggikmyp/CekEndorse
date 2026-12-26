import "server-only";
import { and, asc, desc, eq, inArray, isNull, lt, lte, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import { getDb } from "@/server/db/client";
import { notifications, scheduledJobs } from "@/server/db/schema";

export type ScheduledJobStatus =
  | "pending"
  | "claimed"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface ScheduledJobRecord {
  id: string;
  creatorId: string | null;
  jobType: string;
  payload: Record<string, unknown>;
  runAt: Date;
  status: ScheduledJobStatus;
  idempotencyKey: string;
  attempts: number;
  maxAttempts: number;
  lockedAt: Date | null;
  lastErrorCode: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string | null;
  entityId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

function mapJobRow(row: typeof scheduledJobs.$inferSelect): ScheduledJobRecord {
  return {
    id: row.id,
    creatorId: row.creatorId,
    jobType: row.jobType,
    payload:
      row.payload && typeof row.payload === "object"
        ? (row.payload as Record<string, unknown>)
        : {},
    runAt: row.runAt,
    status: row.status as ScheduledJobStatus,
    idempotencyKey: row.idempotencyKey,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    lockedAt: row.lockedAt,
    lastErrorCode: row.lastErrorCode,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapNotificationRow(
  row: typeof notifications.$inferSelect,
): NotificationRecord {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type,
    title: row.title,
    body: row.body,
    entityId: row.entityId,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

/**
 * Atomically claims due scheduled jobs using `FOR UPDATE SKIP LOCKED` inside
 * a PostgreSQL transaction so concurrent cron invocations never process the same job twice.
 */
export async function claimDueScheduledJobs(params: {
  limit: number;
  now?: Date;
}): Promise<ScheduledJobRecord[]> {
  const db = getDb();
  const now = params.now ?? new Date();

  return db.transaction(async (tx) => {
    const dueRows = await tx
      .select({ id: scheduledJobs.id })
      .from(scheduledJobs)
      .where(
        and(
          eq(scheduledJobs.status, "pending"),
          lte(scheduledJobs.runAt, now),
          lt(scheduledJobs.attempts, scheduledJobs.maxAttempts),
        ),
      )
      .orderBy(asc(scheduledJobs.runAt))
      .limit(params.limit)
      .for("update", { skipLocked: true });

    if (dueRows.length === 0) {
      return [];
    }

    const ids = dueRows.map((row) => row.id);
    const claimed = await tx
      .update(scheduledJobs)
      .set({
        status: "claimed",
        attempts: sql`${scheduledJobs.attempts} + 1`,
        lockedAt: now,
        updatedAt: now,
      })
      .where(inArray(scheduledJobs.id, ids))
      .returning();

    return claimed.map(mapJobRow);
  });
}

export async function markScheduledJobSucceeded(
  jobId: string,
  now = new Date(),
): Promise<void> {
  const db = getDb();
  await db
    .update(scheduledJobs)
    .set({
      status: "succeeded",
      lastErrorCode: null,
      updatedAt: now,
    })
    .where(eq(scheduledJobs.id, jobId));
}

export async function markScheduledJobRetryOrFailed(params: {
  jobId: string;
  attempts: number;
  maxAttempts: number;
  errorCode: string;
  nextRunAt: Date;
  now?: Date;
}): Promise<void> {
  const db = getDb();
  const now = params.now ?? new Date();
  const hasRetriesRemaining = params.attempts < params.maxAttempts;

  await db
    .update(scheduledJobs)
    .set(
      hasRetriesRemaining
        ? {
            status: "pending",
            runAt: params.nextRunAt,
            lockedAt: null,
            lastErrorCode: params.errorCode,
            updatedAt: now,
          }
        : {
            status: "failed",
            lockedAt: null,
            lastErrorCode: params.errorCode,
            updatedAt: now,
          },
    )
    .where(eq(scheduledJobs.id, params.jobId));
}

export async function createReminderNotificationIdempotent(params: {
  userId: string;
  title: string;
  body: string;
  entityId: string;
}): Promise<{ notification: NotificationRecord; deduplicated: boolean }> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, params.userId),
          eq(notifications.type, "reminder_due"),
          eq(notifications.entityId, params.entityId),
        ),
      )
      .limit(1);

    if (existing) {
      return {
        notification: mapNotificationRow(existing),
        deduplicated: true,
      };
    }

    const [created] = await tx
      .insert(notifications)
      .values({
        userId: params.userId,
        type: "reminder_due",
        title: params.title,
        body: params.body,
        entityId: params.entityId,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to insert reminder notification.");
    }

    return {
      notification: mapNotificationRow(created),
      deduplicated: false,
    };
  });
}

export async function listNotificationsByUser(params: {
  userId: string;
  page: number;
  limit: number;
}): Promise<{ items: NotificationRecord[]; total: number; unreadCount: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(eq(notifications.userId, params.userId));

  const [unreadRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, params.userId), isNull(notifications.readAt)));

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, params.userId))
    .orderBy(desc(notifications.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map(mapNotificationRow),
    total: countRow?.count ?? 0,
    unreadCount: unreadRow?.count ?? 0,
  };
}

export async function markNotificationReadById(params: {
  userId: string;
  notificationId: string;
  now?: Date;
}): Promise<NotificationRecord | null> {
  const db = getDb();
  const nowIso = (params.now ?? new Date()).toISOString();

  const [updated] = await db
    .update(notifications)
    .set({
      readAt: sql`COALESCE(${notifications.readAt}, ${nowIso}::timestamptz)`,
    })
    .where(
      and(
        eq(notifications.id, params.notificationId),
        eq(notifications.userId, params.userId),
      ),
    )
    .returning();

  return updated ? mapNotificationRow(updated) : null;
}
