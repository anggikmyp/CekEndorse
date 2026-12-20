import "server-only";
import { AppError } from "@/lib/api/response";
import {
  createOfferLinkSchema,
  resolveOfferLinkTokenSchema,
  uuidParamSchema,
} from "@/lib/validations/offers";
import { assertRole, type AuthenticatedActor } from "@/server/policies/rbac";
import {
  createOfferLink,
  deactivateOfferLink,
  findOfferLinkById,
  findOfferLinkByTokenHash,
  listOfferLinksByCreator,
  type OfferLinkRecord,
} from "@/server/repositories/offer-link.repository";
import {
  enforceRateLimit,
  postgresRateLimitStore,
  type RateLimitStore,
} from "@/server/security/rate-limit";
import {
  generateOfferLinkToken,
  hashOfferLinkToken,
} from "@/server/security/token";

export interface OfferLinkServiceDependencies {
  createOfferLink: typeof createOfferLink;
  listOfferLinksByCreator: typeof listOfferLinksByCreator;
  findOfferLinkById: typeof findOfferLinkById;
  findOfferLinkByTokenHash: typeof findOfferLinkByTokenHash;
  deactivateOfferLink: typeof deactivateOfferLink;
  generateToken: typeof generateOfferLinkToken;
  rateLimitStore: RateLimitStore;
}

const defaultDeps: OfferLinkServiceDependencies = {
  createOfferLink,
  listOfferLinksByCreator,
  findOfferLinkById,
  findOfferLinkByTokenHash,
  deactivateOfferLink,
  generateToken: generateOfferLinkToken,
  rateLimitStore: postgresRateLimitStore,
};

export function isOfferLinkUsable(
  link: Pick<OfferLinkRecord, "isActive" | "disabledAt" | "expiresAt">,
  now = new Date(),
): boolean {
  if (!link.isActive || link.disabledAt !== null) {
    return false;
  }
  if (link.expiresAt !== null && link.expiresAt.getTime() <= now.getTime()) {
    return false;
  }
  return true;
}

export async function createCreatorOfferLinkService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: OfferLinkServiceDependencies = defaultDeps,
  now = new Date(),
): Promise<{
  link: OfferLinkRecord;
  token: string;
  sharePath: string;
}> {
  assertRole(actor, ["creator"]);

  const parsed = createOfferLinkSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data pembuatan tautan tawaran tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  let expiresAt: Date | null = null;
  if (parsed.data.expiresAt) {
    expiresAt = new Date(parsed.data.expiresAt);
    if (expiresAt.getTime() <= now.getTime()) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Tanggal kedaluwarsa harus lebih besar dari waktu sekarang.",
        status: 400,
      });
    }
  }

  const rawToken = deps.generateToken();
  const tokenHash = hashOfferLinkToken(rawToken);

  const link = await deps.createOfferLink({
    creatorId: actor.id,
    tokenHash,
    label: parsed.data.label ?? null,
    expiresAt,
  });

  return {
    link,
    token: rawToken,
    sharePath: `/offer/${rawToken}`,
  };
}

export async function listCreatorOfferLinksService(
  actor: AuthenticatedActor | null | undefined,
  deps: OfferLinkServiceDependencies = defaultDeps,
): Promise<OfferLinkRecord[]> {
  assertRole(actor, ["creator"]);
  return deps.listOfferLinksByCreator(actor.id);
}

/**
 * Narrowly scoped resolver for public/brand offer link lookup (FR-18, FR-19).
 * Never exposes creator private data (email, rate cards, or other links).
 */
export async function resolvePublicOfferLinkService(
  rawToken: string,
  clientKey: string,
  deps: OfferLinkServiceDependencies = defaultDeps,
  now = new Date(),
): Promise<{
  linkId: string;
  creatorDisplayName: string;
  label: string | null;
  isActive: boolean;
  expiresAt: string | null;
}> {
  const parsed = resolveOfferLinkTokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Format token tautan tidak valid.",
      status: 400,
    });
  }

  await enforceRateLimit(
    {
      key: `offer-link-resolve:${clientKey}`,
      limit: 30,
      windowSeconds: 600,
    },
    deps.rateLimitStore,
    now,
  );

  const tokenHash = hashOfferLinkToken(parsed.data);
  const resolved = await deps.findOfferLinkByTokenHash(tokenHash);

  if (!resolved) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tautan tawaran tidak ditemukan.",
      status: 404,
    });
  }

  if (!isOfferLinkUsable(resolved, now)) {
    throw new AppError({
      code: "CONFLICT",
      message: "Tautan tawaran sudah dinonaktifkan atau kedaluwarsa.",
      status: 409,
    });
  }

  return {
    linkId: resolved.id,
    creatorDisplayName: resolved.creatorDisplayName,
    label: resolved.label,
    isActive: resolved.isActive,
    expiresAt: resolved.expiresAt ? resolved.expiresAt.toISOString() : null,
  };
}

/**
 * Deactivates an offer link (FR-18, FR-24).
 * Allowed for the owning Creator OR an active Admin (operational abuse control).
 */
export async function deactivateOfferLinkService(
  actor: AuthenticatedActor | null | undefined,
  rawLinkId: string,
  requestId?: string,
  deps: OfferLinkServiceDependencies = defaultDeps,
): Promise<OfferLinkRecord> {
  assertRole(actor, ["creator", "admin"]);

  const parsedId = uuidParamSchema.safeParse(rawLinkId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID tautan tidak valid.",
      status: 400,
    });
  }

  const existing = await deps.findOfferLinkById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tautan tawaran tidak ditemukan.",
      status: 404,
    });
  }

  if (actor.role === "creator" && existing.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Anda hanya dapat menonaktifkan tautan milik sendiri.",
      status: 403,
    });
  }

  const updated = await deps.deactivateOfferLink({
    linkId: existing.id,
    actorId: actor.id,
    actorRole: actor.role,
    requestId,
  });

  if (!updated) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Tautan tawaran tidak ditemukan.",
      status: 404,
    });
  }

  return updated;
}
