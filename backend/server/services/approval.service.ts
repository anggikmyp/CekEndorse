
import "server-only";

import { z } from "zod";
import { AppError } from "@/lib/api/response";
import {
  assertCanDecideApproval,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  decideCreatorApproval,
  findApprovalById,
  listApprovalsByCreator,
} from "@/server/repositories/approval.repository";

const approvalIdSchema = z.string().uuid();

const decisionSchema = z
  .object({
    payloadHash: z.string().trim().min(1).max(256),
  })
  .strict();

function validateApprovalId(id: string): string {
  const result = approvalIdSchema.safeParse(id);

  if (!result.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID approval tidak valid.",
      status: 400,
    });
  }

  return result.data;
}

function validateDecisionPayload(
  payload: unknown,
): { payloadHash: string } {
  const result = decisionSchema.safeParse(payload);

  if (!result.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Payload keputusan approval tidak valid.",
      status: 400,
    });
  }

  return result.data;
}

export async function listCreatorApprovalsService(
  actor: AuthenticatedActor,
) {
  assertRole(actor, ["creator"]);

  return listApprovalsByCreator(actor.id);
}

async function decideApprovalService(params: {
  actor: AuthenticatedActor;
  approvalId: string;
  payload: unknown;
  decision: "approved" | "rejected";
  requestId?: string;
}) {
  assertRole(params.actor, ["creator"]);

  const approvalId = validateApprovalId(params.approvalId);
  const payload = validateDecisionPayload(params.payload);

  const approval = await findApprovalById(approvalId);

  if (!approval) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Approval tidak ditemukan.",
      status: 404,
    });
  }

  // Pastikan hanya Creator pemilik approval yang dapat memutuskan.
  assertCanDecideApproval(params.actor, approval);

  if (approval.status !== "awaiting_approval") {
    throw new AppError({
      code: "CONFLICT",
      message: "Approval sudah pernah diproses.",
      status: 409,
    });
  }

  if (approval.expiresAt.getTime() <= Date.now()) {
    throw new AppError({
      code: "PRECONDITION_FAILED",
      message: "Masa berlaku approval sudah berakhir.",
      status: 412,
    });
  }

  if (approval.payloadHash !== payload.payloadHash) {
    throw new AppError({
      code: "PRECONDITION_FAILED",
      message: "Payload hash tidak sesuai dengan data approval.",
      status: 412,
    });
  }

  // Repository melakukan update secara atomik dan mencatat audit event.
  const updated = await decideCreatorApproval({
    approvalId,
    creatorId: params.actor.id,
    payloadHash: payload.payloadHash,
    decision: params.decision,
    requestId: params.requestId,
  });

  if (!updated) {
    throw new AppError({
      code: "CONFLICT",
      message:
        "Approval gagal diproses karena status atau masa berlakunya telah berubah.",
      status: 409,
    });
  }

  return updated;
}

export async function approveCreatorApprovalService(params: {
  actor: AuthenticatedActor;
  approvalId: string;
  payload: unknown;
  requestId?: string;
}) {
  return decideApprovalService({
    ...params,
    decision: "approved",
  });
}

export async function rejectCreatorApprovalService(params: {
  actor: AuthenticatedActor;
  approvalId: string;
  payload: unknown;
  requestId?: string;
}) {
  return decideApprovalService({
    ...params,
    decision: "rejected",
  });
}
