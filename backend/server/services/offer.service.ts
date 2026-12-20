import "server-only";
import { AppError } from "@/lib/api/response";
import {
  createCreatorOfferSchema,
  listCreatorOffersQuerySchema,
  updateCreatorOfferSchema,
  uuidParamSchema,
} from "@/lib/validations/offers";
import {
  buildPaginationMeta,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import {
  assertCanMutateOfferAsCreator,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  createOffer,
  deleteCreatorOwnedOffer,
  findLatestOfferAnalysis,
  findOfferById,
  findOfferMessages,
  listOffersByCreator,
  updateCreatorOwnedOffer,
  type OfferAnalysisSummary,
  type OfferMessageRecord,
  type OfferRecord,
} from "@/server/repositories/offer.repository";
import {
  enforceRateLimit,
  postgresRateLimitStore,
  type RateLimitStore,
} from "@/server/security/rate-limit";

export interface OfferServiceDependencies {
  createOffer: typeof createOffer;
  listOffersByCreator: typeof listOffersByCreator;
  findOfferById: typeof findOfferById;
  findOfferMessages: typeof findOfferMessages;
  findLatestOfferAnalysis: typeof findLatestOfferAnalysis;
  updateCreatorOwnedOffer: typeof updateCreatorOwnedOffer;
  deleteCreatorOwnedOffer: typeof deleteCreatorOwnedOffer;
  rateLimitStore: RateLimitStore;
}

const defaultDeps: OfferServiceDependencies = {
  createOffer,
  listOffersByCreator,
  findOfferById,
  findOfferMessages,
  findLatestOfferAnalysis,
  updateCreatorOwnedOffer,
  deleteCreatorOwnedOffer,
  rateLimitStore: postgresRateLimitStore,
};

const CREATOR_OFFER_INTAKE_LIMIT = 30;
const CREATOR_OFFER_INTAKE_WINDOW_SECONDS = 600; // 10 minutes

export async function createCreatorOfferService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: OfferServiceDependencies = defaultDeps,
): Promise<OfferRecord> {
  assertRole(actor, ["creator"]);

  const parsed = createCreatorOfferSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data tawaran tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  await enforceRateLimit(
    {
      key: `offer-intake:creator:${actor.id}`,
      limit: CREATOR_OFFER_INTAKE_LIMIT,
      windowSeconds: CREATOR_OFFER_INTAKE_WINDOW_SECONDS,
    },
    deps.rateLimitStore,
  );

  return deps.createOffer({
    creatorId: actor.id,
    source: "paste",
    sourcePlatform: parsed.data.sourcePlatform ?? null,
    rawText: parsed.data.rawText,
  });
}

export async function listCreatorOffersService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: OfferServiceDependencies = defaultDeps,
): Promise<{ items: OfferRecord[]; pagination: PaginationMeta }> {
  assertRole(actor, ["creator"]);

  const parsed = listCreatorOffersQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter query tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const { page, limit, sortOrder, status } = parsed.data;
  const result = await deps.listOffersByCreator({
    creatorId: actor.id,
    page,
    limit,
    sortOrder,
    status,
  });

  return {
    items: result.items,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}

export async function getCreatorOfferDetailService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  deps: OfferServiceDependencies = defaultDeps,
): Promise<{
  offer: OfferRecord;
  latestAnalysis: OfferAnalysisSummary | null;
  messages: OfferMessageRecord[];
}> {
  assertRole(actor, ["creator"]);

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

  assertCanMutateOfferAsCreator(actor, offer);

  const [latestAnalysis, offerMessages] = await Promise.all([
    deps.findLatestOfferAnalysis(offer.id),
    deps.findOfferMessages(offer.id),
  ]);

  return {
    offer,
    latestAnalysis,
    messages: offerMessages,
  };
}

export async function updateCreatorOfferService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  rawInput: unknown,
  deps: OfferServiceDependencies = defaultDeps,
): Promise<OfferRecord> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const parsedBody = updateCreatorOfferSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data koreksi tawaran tidak valid.",
      status: 400,
      details: { fieldErrors: parsedBody.error.flatten().fieldErrors },
    });
  }

  const existing = await deps.findOfferById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanMutateOfferAsCreator(actor, existing);

  const { clearRawText, ...rest } = parsedBody.data;
  const updated = await deps.updateCreatorOwnedOffer(existing.id, actor.id, {
    ...rest,
    ...(clearRawText ? { rawText: null } : {}),
  });

  if (!updated) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  return updated;
}

export async function deleteCreatorOfferService(
  actor: AuthenticatedActor | null | undefined,
  rawOfferId: string,
  requestId?: string,
  deps: OfferServiceDependencies = defaultDeps,
): Promise<{ id: string; deleted: true }> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawOfferId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tawaran tidak valid.",
      status: 400,
    });
  }

  const existing = await deps.findOfferById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  assertCanMutateOfferAsCreator(actor, existing);

  const deleted = await deps.deleteCreatorOwnedOffer({
    offerId: existing.id,
    creatorId: actor.id,
    requestId,
  });

  if (!deleted) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tawaran tidak ditemukan.",
      status: 404,
    });
  }

  return { id: existing.id, deleted: true };
}
