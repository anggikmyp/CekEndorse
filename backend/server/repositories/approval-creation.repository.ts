
import "server-only";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { AppError } from "@/lib/api/response";
import { getDb } from "@/server/db/client";
import {
  approvalEvents,
  approvals,
  auditLogs,
  offers,
} from "@/server/db/schema";
import {
  getToolPolicy,
  isAllowedTool,
} from "@/server/policies/tool-tiers";

type JsonObject = Record<string, unknown>;

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    const result = JSON.stringify(value);

    if (result === undefined) {
      throw new Error("Invalid JSON value");
    }

    return result;
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(",")}]`;
  }

  const record = value as Record<string, unknown>;

  return `{${Object.keys(record)
    .sort()
    .map((key) => {
      const item = record[key];

      if (
        item === undefined ||
        typeof item === "function" ||
        typeof item === "symbol"
      ) {
        throw new Error("Unsupported JSON value");
      }

      return `${JSON.stringify(key)}:${canonicalize(item)}`;
    })
    .join(",")}}`;
}

function validatePayload(payload: unknown): JsonObject {
  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Payload tool harus berupa object JSON.",
      status: 400,
    });
  }

  let serialized: string;

  try {
    serialized = canonicalize(payload);
  } catch {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Payload mengandung data JSON yang tidak valid.",
      status: 400,
    });
  }

  if (Buffer.byteLength(serialized, "utf8") > 32_768) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Ukuran payload terlalu besar.",
      status: 400,
    });
  }

  return JSON.parse(serialized) as JsonObject;
}

export async function createApproval(params: {
  offerId: string;
  creatorId: string;
  toolName: string;
  payload: unknown;
  idempotencyKey: string;
  expiresInMinutes?: number;
  requestId?: string;
}) {
  if (!isAllowedTool(params.toolName)) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Tool tidak terdaftar.",
      status: 400,
    });
  }

  const policy = getToolPolicy(params.toolName);

  if (!policy.requiresApproval || policy.tier < 1) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Tool ini tidak menggunakan approval.",
      status: 400,
    });
  }

  const idempotencyKey = params.idempotencyKey.trim();

  if (idempotencyKey.length < 8 || idempotencyKey.length > 256) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Idempotency-Key harus berisi 8–256 karakter.",
      status: 400,
    });
  }

  const payloadSnapshot = validatePayload(params.payload);
  const payloadHash = createHash("sha256")
    .update(canonicalize(payloadSnapshot))
    .digest("hex");

  const expiresInMinutes = params.expiresInMinutes ?? 60;

  if (
    !Number.isInteger(expiresInMinutes) ||
    expiresInMinutes < 1 ||
    expiresInMinutes > 1440
  ) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Masa berlaku approval tidak valid.",
      status: 400,
    });
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [offer] = await tx
      .select({
        id: offers.id,
        creatorId: offers.creatorId,
      })
      .from(offers)
      .where(
        and(
          eq(offers.id, params.offerId),
          eq(offers.creatorId, params.creatorId),
        ),
      )
      .limit(1);

    if (!offer) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Tawaran tidak ditemukan.",
        status: 404,
      });
    }

    const [created] = await tx
      .insert(approvals)
      .values({
        offerId: offer.id,
        creatorId: offer.creatorId,
        requestedBy: "agent",
        toolName: params.toolName,
        toolTier: policy.tier,
        payloadSnapshot,
        payloadHash,
        status: "awaiting_approval",
        idempotencyKey,
        expiresAt: new Date(
          Date.now() + expiresInMinutes * 60_000,
        ),
      })
      .onConflictDoNothing({
        target: approvals.idempotencyKey,
      })
      .returning();

    if (!created) {
      const [existing] = await tx
        .select()
        .from(approvals)
        .where(eq(approvals.idempotencyKey, idempotencyKey))
        .limit(1);

      if (
        !existing ||
        existing.creatorId !== params.creatorId ||
        existing.offerId !== params.offerId ||
        existing.toolName !== params.toolName ||
        existing.payloadHash !== payloadHash
      ) {
        throw new AppError({
          code: "IDEMPOTENCY_CONFLICT",
          message: "Idempotency-Key sudah digunakan untuk permintaan berbeda.",
          status: 409,
        });
      }

      return existing;
    }

    await tx.insert(approvalEvents).values({
      approvalId: created.id,
      actorId: params.creatorId,
      eventType: "created",
      payloadHash,
    });

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "system",
      entityType: "approval",
      entityId: created.id,
      action: "approval.created",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: {
        offerId: created.offerId,
        toolName: created.toolName,
        toolTier: created.toolTier,
      },
    });

    return created;
  });
}
