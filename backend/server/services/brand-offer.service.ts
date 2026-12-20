import "server-only";
import { AppError } from "@/lib/api/response";
import {
  brandOfferSubmissionSchema,
  brandRespondSchema,
  uuidParamSchema,
  type BrandOfferSubmissionInput,
} from "@/lib/validations/offers";
import {
  buildPaginationMeta,
  paginationQuerySchema,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import {
  assertCanReadOffer,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import { findOfferLinkByTokenHash } from "@/server/repositories/offer-link.repository";
import {
  createOffer,
  findBrandOfferByIdempotencyKey,
  findOfferById,
  findOfferMessages,
  listOffersByBrand,
  recordBrandOfferResponse,
  type BrandSafeOfferSummary,
  type OfferMessageRecord,
} from "@/server/repositories/offer.repository";
import {
  enforceRateLimit,
  postgresRateLimitStore,
  type RateLimitStore,
} from "@/server/security/rate-limit";
import { hashOfferLinkToken } from "@/server/security/token";
import { isOfferLinkUsable } from "@/server/services/offer-link.service";
import type { BrandResponse, OfferStatus } from "@/types/domain";

export interface BrandOfferServiceDependencies {
  findOfferLinkByTokenHash: typeof findOfferLinkByTokenHash;
  findBrandOfferByIdempotencyKey: typeof findBrandOfferByIdempotencyKey;
  createOffer: typeof createOffer;
  listOffersByBrand: typeof listOffersByBrand;
  findOfferById: typeof findOfferById;
  findOfferMessages: typeof findOfferMessages;
  recordBrandOfferResponse: typeof recordBrandOfferResponse;
  rateLimitStore: RateLimitStore;
}

const defaultDeps: BrandOfferServiceDependencies = {
  findOfferLinkByTokenHash,
  findBrandOfferByIdempotencyKey,
  createOffer,
  listOffersByBrand,
  findOfferById,
  findOfferMessages,
  recordBrandOfferResponse,
  rateLimitStore: postgresRateLimitStore,
};

const BRAND_ALLOWED_RESPONSE_FROM_STATUSES: readonly OfferStatus[] = [
  "replied",
  "negotiating",
];

export function resolveNextStatusFromBrandDecision(
  decision: BrandResponse,
): OfferStatus {
  if (decision === "agree") return "accepted";
  if (decision === "negotiate") return "negotiating";
  return "rejected";
}

/**
 * Formats structured brand form submission into plain untrusted text for
 * downstream AI extraction & risk inspection (FR-19, FR-22).
 */
export function formatStructuredBrandOfferText(
  input: BrandOfferSubmissionInput,
): string {
  const lines = [
    `Nama Brand: ${input.brandName}`,
    `Konten: ${input.contentQuantity}x ${input.contentType}`,
    `Anggaran: ${input.budgetAmount !== undefined ? `${input.budgetCurrency} ${input.budgetAmount}` : "tidak disebutkan"}`,
    `Tenggat: ${input.deadline ?? "tidak disebutkan"}`,
    `Hak Pakai: ${input.usageRights ?? "tidak disebutkan"}`,
    `Revisi: ${input.revisions !== undefined ? String(input.revisions) : "tidak disebutkan"}`,
    `Cara Bayar: ${input.paymentTerms ?? "tidak disebutkan"}`,
  ];

  if (input.notes) {
    lines.push(`Catatan Brand: ${input.notes}`);
  }

  return lines.join("\n");
}

/**
 * Brand submits a structured offer through a creator's active offer link (FR-19, FR-22).
 *
 * SECURITY:
 * - Creator target is resolved strictly from hashed link token (never from request body).
 * - Disabled or expired links are rejected.
 * - Rate limited both per brand and per offer link.
 */
export async function submitBrandOfferService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  idempotencyKey: string | null | undefined,
  deps: BrandOfferServiceDependencies = defaultDeps,
  now = new Date(),
): Promise<{ offer: BrandSafeOfferSummary; deduplicated: boolean }> {
  assertRole(actor, ["brand"]);

  const trimmedKey = idempotencyKey?.trim();
  if (!trimmedKey || trimmedKey.length < 8 || trimmedKey.length > 128) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Header Idempotency-Key wajib diisi (8–128 karakter).",
      status: 400,
    });
  }

  const parsed = brandOfferSubmissionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data formulir tawaran brand tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const existing = await deps.findBrandOfferByIdempotencyKey(
    actor.id,
    trimmedKey,
  );
  if (existing) {
    return { offer: existing, deduplicated: true };
  }

  await enforceRateLimit(
    {
      key: `brand-submit:brand:${actor.id}`,
      limit: 10,
      windowSeconds: 600,
    },
    deps.rateLimitStore,
    now,
  );

  const tokenHash = hashOfferLinkToken(parsed.data.token);
  const link = await deps.findOfferLinkByTokenHash(tokenHash);

  if (!link) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tautan tawaran tidak ditemukan.",
      status: 404,
    });
  }

  if (!isOfferLinkUsable(link, now)) {
    throw new AppError({
      code: "CONFLICT",
      message: "Tautan tawaran sudah dinonaktifkan atau kedaluwarsa.",
      status: 409,
    });
  }

  await enforceRateLimit(
    {
      key: `brand-submit:link:${link.id}`,
      limit: 20,
      windowSeconds: 600,
    },
    deps.rateLimitStore,
    now,
  );

  const created = await deps.createOffer({
    creatorId: link.creatorId,
    brandId: actor.id,
    offerLinkId: link.id,
    source: "form",
    sourcePlatform: "formulir",
    rawText: formatStructuredBrandOfferText(parsed.data),
    brandName: parsed.data.brandName,
    budgetAmount: parsed.data.budgetAmount ?? null,
    budgetCurrency: parsed.data.budgetCurrency,
    idempotencyKey: trimmedKey,
  });

  return {
    offer: {
      id: created.id,
      brandName: created.brandName,
      budgetAmount: created.budgetAmount,
      budgetCurrency: created.budgetCurrency,
      status: created.status,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    },
    deduplicated: false,
  };
}

export async function listBrandOffersService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: BrandOfferServiceDependencies = defaultDeps,
): Promise<{ items: BrandSafeOfferSummary[]; pagination: PaginationMeta }> {
  assertRole(actor, ["brand"]);

  const parsed = paginationQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter query tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const { page, limit, sortOrder } = parsed.data;
  const result = await deps.listOffersByBrand({
    brandId: actor.id,
    page,
    limit,
    sortOrder,
  });

  return {
    items: result.items,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}

/**
 * Returns brand-safe offer detail + ONLY brand_visible messages (FR-20).
 * Never exposes creator rate cards, internal drafts, risk flags, or agent logs.
 */
export async function getBrandOfferDetailService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  deps: BrandOfferServiceDependencies = defaultDeps,
): Promise<{
  offer: BrandSafeOfferSummary;
  messages: OfferMessageRecord[];
}> {
  assertRole(actor, ["brand"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const offer = await deps.findOfferById(parsedId.data);
  if (!offer) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanReadOffer(actor, offer);

  const visibleMessages = await deps.findOfferMessages(offer.id, {
    brandVisibleOnly: true,
  });

  return {
    offer: {
      id: offer.id,
      brandName: offer.brandName,
      budgetAmount: offer.budgetAmount,
      budgetCurrency: offer.budgetCurrency,
      status: offer.status,
      createdAt: offer.createdAt,
      updatedAt: offer.updatedAt,
    },
    messages: visibleMessages,
  };
}

/**
 * Records a brand response (agree, negotiate, reject) on its own offer (FR-21, FR-22).
 */
export async function respondToOfferAsBrandService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  rawInput: unknown,
  requestId?: string,
  deps: BrandOfferServiceDependencies = defaultDeps,
): Promise<{
  offer: BrandSafeOfferSummary;
  message: OfferMessageRecord;
}> {
  assertRole(actor, ["brand"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const parsedBody = brandRespondSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data jawaban brand tidak valid.",
      status: 400,
      details: { fieldErrors: parsedBody.error.flatten().fieldErrors },
    });
  }

  const offer = await deps.findOfferById(parsedId.data);
  if (!offer) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanReadOffer(actor, offer);

  if (!BRAND_ALLOWED_RESPONSE_FROM_STATUSES.includes(offer.status)) {
    throw new AppError({
      code: "CONFLICT",
      message: `Tawaran berstatus '${offer.status}' belum atau tidak dapat dijawab lagi oleh brand.`,
      status: 409,
    });
  }

  const nextStatus = resolveNextStatusFromBrandDecision(parsedBody.data.decision);
  const defaultMessages: Record<BrandResponse, string> = {
    agree: "Brand menyetujui balasan kreator.",
    negotiate: parsedBody.data.message ?? "",
    reject: "Brand menolak tawaran/negosiasi ini.",
  };

  return deps.recordBrandOfferResponse({
    offerId: offer.id,
    brandId: actor.id,
    decision: parsedBody.data.decision,
    messageBody: parsedBody.data.message || defaultMessages[parsedBody.data.decision],
    nextStatus,
    requestId,
  });
}
