import "server-only";

import { z } from "zod";
import { AppError } from "@/lib/api/response";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import { assertCanMutateOfferAsCreator } from "@/server/policies/rbac";
import {
  findOfferById,
  type OfferRecord,
} from "@/server/repositories/offer.repository";
import {
  createApproval,
} from "@/server/repositories/approval-creation.repository";
import {
  isAllowedTool,
  getToolPolicy,
} from "@/server/policies/tool-tiers";

const requestSchema = z.object({
  offerId: z.string().uuid(),
  toolName: z.string().min(1).max(100),
  payload: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().trim().min(8).max(256),
  expiresInMinutes: z.number().int().min(1).max(1440).optional(),
}).strict();

export interface ApprovalCreationServiceDependencies {
  findOfferById: typeof findOfferById;
  createApproval: typeof createApproval;
}

const defaultDeps: ApprovalCreationServiceDependencies = {
  findOfferById,
  createApproval,
};

export async function createCreatorApprovalService(params: {
  actor: AuthenticatedActor;
  payload: unknown;
  requestId?: string;
  deps?: ApprovalCreationServiceDependencies;
}) {
  const deps = params.deps ?? defaultDeps;

  if (params.actor.role !== "creator") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Hanya kreator yang dapat membuat approval.",
      status: 403,
    });
  }

  if (params.actor.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Akun Anda sedang dinonaktifkan.",
      status: 403,
    });
  }

  const parsed = requestSchema.safeParse(params.payload);

  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data permintaan approval tidak valid.",
      status: 400,
    });
  }

  const input = parsed.data;

  if (!isAllowedTool(input.toolName)) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Tool tidak terdaftar.",
      status: 400,
    });
  }

  const policy = getToolPolicy(input.toolName);

  if (!policy.requiresApproval) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Tool tidak membutuhkan approval.",
      status: 400,
    });
  }

  const offer: OfferRecord | null = await deps.findOfferById(input.offerId);

  if (!offer) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanMutateOfferAsCreator(params.actor, offer);

  return deps.createApproval({
    offerId: input.offerId,
    creatorId: params.actor.id,
    toolName: input.toolName,
    payload: input.payload,
    idempotencyKey: input.idempotencyKey,
    expiresInMinutes: input.expiresInMinutes,
    requestId: params.requestId,
  });
}
