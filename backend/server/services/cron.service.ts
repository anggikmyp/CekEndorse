import "server-only";
import { timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/api/response";
import { parseServerEnv } from "@/lib/env";
import { uuidParamSchema } from "@/lib/validations/offers";
import {
  buildPaginationMeta,
  paginationQuerySchema,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import { assertRole, type AuthenticatedActor } from "@/server/policies/rbac";
import {
  claimDueScheduledJobs,
  createReminderNotificationIdempotent,
  listNotificationsByUser,
  markNotificationReadById,
  markScheduledJobRetryOrFailed,
  markScheduledJobSucceeded,
  type NotificationRecord,
} from "@/server/repositories/job.repository";

export interface CronServiceDependencies {
  claimDueScheduledJobs: typeof claimDueScheduledJobs;
  markScheduledJobSucceeded: typeof markScheduledJobSucceeded;
  markScheduledJobRetryOrFailed: typeof markScheduledJobRetryOrFailed;
  createReminderNotificationIdempotent: typeof createReminderNotificationIdempotent;
}

const defaultCronDeps: CronServiceDependencies = {
  claimDueScheduledJobs,
  markScheduledJobSucceeded,
  markScheduledJobRetryOrFailed,
  createReminderNotificationIdempotent,
};

export interface NotificationServiceDependencies {
  listNotificationsByUser: typeof listNotificationsByUser;
  markNotificationReadById: typeof markNotificationReadById;
}

const defaultNotificationDeps: NotificationServiceDependencies = {
  listNotificationsByUser,
  markNotificationReadById,
};

/**
 * Validates Cron endpoint access via `x-cron-secret` or `Authorization: Bearer <secret>`
 * using constant-time comparison (Phase B9.2).
 */
export function verifyCronSecret(
  request: Request,
  configuredSecret?: string,
): void {
  const expectedSecret = (
    configuredSecret ?? parseServerEnv().CRON_SECRET
  )?.trim();

  if (!expectedSecret) {
    throw new AppError({
      code: "SERVICE_UNAVAILABLE",
      message: "CRON_SECRET belum dikonfigurasi di server.",
      status: 503,
    });
  }

  const headerSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  const bearerSecret = /^Bearer\s+/i.test(authHeader)
    ? authHeader.replace(/^Bearer\s+/i, "").trim()
    : "";

  const candidate = headerSecret || bearerSecret;
  if (!candidate) {
    throw new AppError({
      code: "UNAUTHORIZED",
      message: "Kredensial cron tidak valid atau tidak disertakan.",
      status: 401,
    });
  }

  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  const candidateBuf = Buffer.from(candidate, "utf8");
  if (
    expectedBuf.length !== candidateBuf.length ||
    !timingSafeEqual(expectedBuf, candidateBuf)
  ) {
    throw new AppError({
      code: "UNAUTHORIZED",
      message: "Kredensial cron tidak valid.",
      status: 401,
    });
  }
}

/**
 * Exponential backoff delay for transient scheduled-job failures (5m, 10m, 20m, capped at 60m).
 */
export function computeRetryBackoffMs(attempts: number): number {
  const exponent = Math.max(0, attempts - 1);
  return Math.min(60 * 60_000, 5 * 60_000 * 2 ** exponent);
}

function resolveNotificationEntityId(
  payload: Record<string, unknown>,
  fallbackJobId: string,
): string {
  const candidates = [payload.eventId, payload.offerId];
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const parsed = uuidParamSchema.safeParse(candidate);
      if (parsed.success) {
        return parsed.data;
      }
    }
  }
  return fallbackJobId;
}

export interface ProcessScheduledJobsResult {
  claimed: number;
  succeeded: number;
  retried: number;
  failed: number;
  processedAt: string;
}

export async function processDueScheduledJobsService(
  deps: CronServiceDependencies = defaultCronDeps,
  options: { limit?: number; now?: Date } = {},
): Promise<ProcessScheduledJobsResult> {
  const limit = Math.max(1, Math.min(50, options.limit ?? 20));
  const now = options.now ?? new Date();

  const jobs = await deps.claimDueScheduledJobs({ limit, now });

  let succeeded = 0;
  let retried = 0;
  let failed = 0;

  for (const job of jobs) {
    try {
      if (job.jobType === "send_reminder" && job.creatorId) {
        const title =
          typeof job.payload.title === "string" && job.payload.title.trim().length > 0
            ? job.payload.title.trim()
            : "Pengingat Jadwal Endorsement";
        const body =
          typeof job.payload.offerId === "string"
            ? "Pengingat jadwal untuk tawaran endorsement terkait telah jatuh tempo."
            : "Pengingat jadwal endorsement Anda telah jatuh tempo.";
        const entityId = resolveNotificationEntityId(job.payload, job.id);

        await deps.createReminderNotificationIdempotent({
          userId: job.creatorId,
          title,
          body,
          entityId,
        });
        await deps.markScheduledJobSucceeded(job.id, now);
        succeeded += 1;
      } else {
        throw new AppError({
          code: "VALIDATION_ERROR",
          message: `Tipe job '${job.jobType}' tidak didukung atau kehilangan creatorId.`,
          status: 400,
        });
      }
    } catch (error) {
      const errorCode =
        error instanceof AppError ? error.code : "CRON_JOB_FAILED";
      const nextRunAt = new Date(
        now.getTime() + computeRetryBackoffMs(job.attempts),
      );
      await deps.markScheduledJobRetryOrFailed({
        jobId: job.id,
        attempts: job.attempts,
        maxAttempts: job.maxAttempts,
        errorCode,
        nextRunAt,
        now,
      });

      if (job.attempts < job.maxAttempts) {
        retried += 1;
      } else {
        failed += 1;
      }
    }
  }

  return {
    claimed: jobs.length,
    succeeded,
    retried,
    failed,
    processedAt: now.toISOString(),
  };
}

export async function listUserNotificationsService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: NotificationServiceDependencies = defaultNotificationDeps,
): Promise<{
  items: NotificationRecord[];
  unreadCount: number;
  pagination: PaginationMeta;
}> {
  assertRole(actor, ["creator", "brand"]);

  const parsed = paginationQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter daftar notifikasi tidak valid.",
      status: 400,
    });
  }

  const { page, limit } = parsed.data;
  const result = await deps.listNotificationsByUser({
    userId: actor.id,
    page,
    limit,
  });

  return {
    items: result.items,
    unreadCount: result.unreadCount,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}

export async function markUserNotificationReadService(
  actor: AuthenticatedActor | null | undefined,
  rawNotificationId: string,
  deps: NotificationServiceDependencies = defaultNotificationDeps,
): Promise<NotificationRecord> {
  assertRole(actor, ["creator", "brand"]);

  const parsedId = uuidParamSchema.safeParse(rawNotificationId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID notifikasi tidak valid.",
      status: 400,
    });
  }

  const updated = await deps.markNotificationReadById({
    userId: actor.id,
    notificationId: parsedId.data,
  });

  if (!updated) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Notifikasi tidak ditemukan.",
      status: 404,
    });
  }

  return updated;
}
