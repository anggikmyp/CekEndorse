import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/api/response";
import { uuidParamSchema } from "@/lib/validations/offers";
import {
  buildPaginationMeta,
  paginationQuerySchema,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import { TOOL_INPUT_SCHEMAS } from "@/server/ai/tool-registry";
import {
  assertCanDecideApproval,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import { isAllowedTool } from "@/server/policies/tool-tiers";
import {
  approveApprovalRecord,
  findApprovalById,
  listApprovalEventsByApprovalId,
  listApprovalsByCreator,
  markApprovalExpiredRecord,
  rejectApprovalRecord,
  updateApprovalPayloadAndInvalidate,
  type ApprovalEventRecord,
  type ApprovalRecord,
} from "@/server/repositories/approval.repository";
import {
  computePayloadHash,
  verifyPayloadHash,
} from "@/server/security/payload-hash";
import { APPROVAL_STATUSES, type ApprovalStatus } from "@/types/domain";

const listApprovalsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(APPROVAL_STATUSES).optional(),
  offerId: z.string().uuid().optional(),
});

const approveRequestSchema = z.object({
  payloadHash: z.string().trim().min(32).max(128),
});

const editApprovalPayloadRequestSchema = z.object({
  payload: z.record(z.unknown()),
});

export interface ApprovalServiceDependencies {
  listApprovalsByCreator: typeof listApprovalsByCreator;
  findApprovalById: typeof findApprovalById;
  listApprovalEventsByApprovalId: typeof listApprovalEventsByApprovalId;
  updateApprovalPayloadAndInvalidate: typeof updateApprovalPayloadAndInvalidate;
  markApprovalExpiredRecord: typeof markApprovalExpiredRecord;
  approveApprovalRecord: typeof approveApprovalRecord;
  rejectApprovalRecord: typeof rejectApprovalRecord;
}

const defaultDeps: ApprovalServiceDependencies = {
  listApprovalsByCreator,
  findApprovalById,
  listApprovalEventsByApprovalId,
  updateApprovalPayloadAndInvalidate,
  markApprovalExpiredRecord,
  approveApprovalRecord,
  rejectApprovalRecord,
};

export async function listCreatorApprovalsService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: ApprovalServiceDependencies = defaultDeps,
): Promise<{ items: ApprovalRecord[]; pagination: PaginationMeta }> {
  assertRole(actor, ["creator"]);

  const parsed = listApprovalsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter daftar persetujuan tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const { page, limit, status, offerId } = parsed.data;
  const result = await deps.listApprovalsByCreator({
    creatorId: actor.id,
    status: status as ApprovalStatus | undefined,
    offerId,
    page,
    limit,
  });

  return {
    items: result.items,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}

export async function getCreatorApprovalDetailService(
  actor: AuthenticatedActor | null | undefined,
  rawApprovalId: string,
  deps: ApprovalServiceDependencies = defaultDeps,
): Promise<{ approval: ApprovalRecord; events: ApprovalEventRecord[] }> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawApprovalId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID persetujuan tidak valid.",
      status: 400,
    });
  }

  const approval = await deps.findApprovalById(parsedId.data);
  if (!approval) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data persetujuan tidak ditemukan.",
      status: 404,
    });
  }

  assertCanDecideApproval(actor, approval);
  const events = await deps.listApprovalEventsByApprovalId(approval.id);
  return { approval, events };
}

/**
 * Allows the owning creator to edit an approval payload before execution.
 * Editing ALWAYS computes a new payloadHash and invalidates any previous approval (FR-09).
 */
export async function editApprovalPayloadService(
  actor: AuthenticatedActor | null | undefined,
  rawApprovalId: string,
  rawInput: unknown,
  requestId?: string,
  deps: ApprovalServiceDependencies = defaultDeps,
  now = new Date(),
): Promise<ApprovalRecord> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawApprovalId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID persetujuan tidak valid.",
      status: 400,
    });
  }

  const parsedBody = editApprovalPayloadRequestSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Payload perubahan persetujuan tidak valid.",
      status: 400,
    });
  }

  const existing = await deps.findApprovalById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data persetujuan tidak ditemukan.",
      status: 404,
    });
  }

  assertCanDecideApproval(actor, existing);

  if (existing.expiresAt.getTime() <= now.getTime()) {
    await deps.markApprovalExpiredRecord({
      approvalId: existing.id,
      creatorId: actor.id,
      payloadHash: existing.payloadHash,
    });
    throw new AppError({
      code: "CONFLICT",
      message: "Permintaan persetujuan ini sudah kedaluwarsa.",
      status: 409,
    });
  }

  if (
    existing.status !== "awaiting_approval" &&
    existing.status !== "approved" &&
    existing.status !== "failed"
  ) {
    throw new AppError({
      code: "CONFLICT",
      message: `Persetujuan berstatus '${existing.status}' tidak dapat diubah lagi.`,
      status: 409,
    });
  }

  if (!isAllowedTool(existing.toolName)) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Tool pada persetujuan ini tidak terdaftar di allowlist backend.",
      status: 403,
    });
  }

  // Strip offerId before validating against strict tool schema, then re-attach immutable offerId
  const candidateFields = { ...parsedBody.data.payload };
  delete candidateFields.offerId;

  const toolValidation =
    TOOL_INPUT_SCHEMAS[existing.toolName].safeParse(candidateFields);
  if (!toolValidation.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Perubahan payload tidak sesuai skema tool yang diizinkan.",
      status: 400,
      details: { fieldErrors: toolValidation.error.flatten().fieldErrors },
    });
  }

  const updatedSnapshot: Record<string, unknown> = {
    ...(toolValidation.data as Record<string, unknown>),
    offerId: existing.offerId,
  };
  const newPayloadHash = computePayloadHash(updatedSnapshot);

  const updated = await deps.updateApprovalPayloadAndInvalidate({
    approvalId: existing.id,
    creatorId: actor.id,
    payloadSnapshot: updatedSnapshot,
    newPayloadHash,
    requestId,
  });

  if (!updated) {
    throw new AppError({
      code: "CONFLICT",
      message: "Gagal memperbarui payload persetujuan karena status berubah.",
      status: 409,
    });
  }

  return updated;
}

/**
 * Approves a pending Tier 1/2 action after strict creator ownership, expiry,
 * and payloadHash verification (FR-09, Phase B7.2).
 */
export async function approveApprovalService(
  actor: AuthenticatedActor | null | undefined,
  rawApprovalId: string,
  rawInput: unknown,
  requestId?: string,
  deps: ApprovalServiceDependencies = defaultDeps,
  now = new Date(),
): Promise<ApprovalRecord> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawApprovalId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID persetujuan tidak valid.",
      status: 400,
    });
  }

  const parsedBody = approveRequestSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "payloadHash wajib disertakan untuk konfirmasi persetujuan.",
      status: 400,
    });
  }

  const existing = await deps.findApprovalById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data persetujuan tidak ditemukan.",
      status: 404,
    });
  }

  assertCanDecideApproval(actor, existing);

  if (existing.expiresAt.getTime() <= now.getTime()) {
    await deps.markApprovalExpiredRecord({
      approvalId: existing.id,
      creatorId: actor.id,
      payloadHash: existing.payloadHash,
    });
    throw new AppError({
      code: "CONFLICT",
      message: "Permintaan persetujuan sudah kedaluwarsa.",
      status: 409,
    });
  }

  if (existing.status !== "awaiting_approval") {
    throw new AppError({
      code: "CONFLICT",
      message: `Persetujuan berstatus '${existing.status}' tidak dapat disetujui lagi.`,
      status: 409,
    });
  }

  const submittedHash = parsedBody.data.payloadHash.trim().toLowerCase();
  if (
    submittedHash !== existing.payloadHash.toLowerCase() ||
    !verifyPayloadHash(existing.payloadSnapshot, submittedHash)
  ) {
    throw new AppError({
      code: "PRECONDITION_FAILED",
      message:
        "Hash payload tidak cocok dengan pratinjau terbaru. Muat ulang pratinjau sebelum menyetujui.",
      status: 412,
    });
  }

  const approved = await deps.approveApprovalRecord({
    approvalId: existing.id,
    creatorId: actor.id,
    expectedPayloadHash: existing.payloadHash,
    requestId,
  });

  if (!approved) {
    throw new AppError({
      code: "CONFLICT",
      message: "Persetujuan tidak lagi dalam status menunggu atau sudah berubah.",
      status: 409,
    });
  }

  return approved;
}

export async function rejectApprovalService(
  actor: AuthenticatedActor | null | undefined,
  rawApprovalId: string,
  requestId?: string,
  deps: ApprovalServiceDependencies = defaultDeps,
): Promise<ApprovalRecord> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawApprovalId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID persetujuan tidak valid.",
      status: 400,
    });
  }

  const existing = await deps.findApprovalById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data persetujuan tidak ditemukan.",
      status: 404,
    });
  }

  assertCanDecideApproval(actor, existing);

  if (existing.status !== "awaiting_approval" && existing.status !== "approved") {
    throw new AppError({
      code: "CONFLICT",
      message: `Persetujuan berstatus '${existing.status}' tidak dapat ditolak.`,
      status: 409,
    });
  }

  const rejected = await deps.rejectApprovalRecord({
    approvalId: existing.id,
    creatorId: actor.id,
    requestId,
  });

  if (!rejected) {
    throw new AppError({
      code: "CONFLICT",
      message: "Gagal menolak persetujuan karena status telah berubah.",
      status: 409,
    });
  }

  return rejected;
}
