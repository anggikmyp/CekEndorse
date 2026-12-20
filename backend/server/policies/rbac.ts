import "server-only";
import { AppError } from "@/lib/api/response";
import type { AccountStatus, UserRole } from "@/types/domain";

export interface AuthenticatedActor {
  id: string;
  role: UserRole;
  status: AccountStatus;
  email?: string;
  isDemo: boolean;
}

export interface OwnedOfferScope {
  id: string;
  creatorId: string;
  brandId: string | null;
}

export interface OwnedRateCardScope {
  id: string;
  creatorId: string;
}

export interface OwnedAnalysisScope {
  id: string;
  creatorId: string;
}

export interface MessageAccessScope {
  id: string;
  offerId: string;
  visibility: "internal_draft" | "brand_visible";
}

export interface ApprovalAccessScope {
  id: string;
  creatorId: string;
}

export function assertAuthenticated(
  actor: AuthenticatedActor | null | undefined,
): asserts actor is AuthenticatedActor {
  if (!actor) {
    throw new AppError({
      code: "UNAUTHORIZED",
      message: "Autentikasi diperlukan untuk mengakses resource ini.",
      status: 401,
    });
  }
}

export function assertActiveAccount(
  actor: AuthenticatedActor | null | undefined,
): asserts actor is AuthenticatedActor {
  assertAuthenticated(actor);
  if (actor.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Akun Anda sedang dinonaktifkan.",
      status: 403,
    });
  }
}

export function assertRole(
  actor: AuthenticatedActor | null | undefined,
  allowedRoles: readonly UserRole[],
): asserts actor is AuthenticatedActor {
  assertActiveAccount(actor);
  if (!allowedRoles.includes(actor.role)) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Peran Anda tidak diizinkan mengakses resource ini.",
      status: 403,
    });
  }
}

export function assertPublicRegistrationRole(
  role: string,
): asserts role is "creator" | "brand" {
  if (role !== "creator" && role !== "brand") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Registrasi publik hanya tersedia untuk peran creator atau brand.",
      status: 403,
    });
  }
}

export function assertNoSelfPrivilegeEscalation(
  payload: Record<string, unknown>,
): void {
  const forbiddenFields = ["role", "status", "isDemo", "is_demo", "verificationStatus", "verification_status"];
  for (const field of forbiddenFields) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      throw new AppError({
        code: "FORBIDDEN",
        message: "Pengguna tidak diperbolehkan mengubah hak akses atau status akun sendiri.",
        status: 403,
      });
    }
  }
}

/**
 * Offer read policy (Architecture 18.2 & 19.3):
 * - Creator: only own offers (creatorId === actor.id)
 * - Brand: only own submitted offers (brandId === actor.id)
 * - Admin: DENIED private offer content
 */
export function assertCanReadOffer(
  actor: AuthenticatedActor | null | undefined,
  offer: OwnedOfferScope,
): void {
  assertActiveAccount(actor);

  if (actor.role === "creator" && offer.creatorId === actor.id) {
    return;
  }

  if (actor.role === "brand" && offer.brandId !== null && offer.brandId === actor.id) {
    return;
  }

  throw new AppError({
    code: "FORBIDDEN",
    message: "Anda tidak memiliki akses ke tawaran ini.",
    status: 403,
  });
}

export function assertCanMutateOfferAsCreator(
  actor: AuthenticatedActor | null | undefined,
  offer: OwnedOfferScope,
): void {
  assertRole(actor, ["creator"]);
  if (offer.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Anda hanya dapat mengubah tawaran milik sendiri.",
      status: 403,
    });
  }
}

/**
 * Rate card policy: Creator owner ONLY. Brand and Admin strictly denied.
 */
export function assertCanAccessRateCard(
  actor: AuthenticatedActor | null | undefined,
  rateCard: OwnedRateCardScope,
): void {
  assertRole(actor, ["creator"]);
  if (rateCard.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Anda tidak memiliki akses ke rate card ini.",
      status: 403,
    });
  }
}

/**
 * Analysis & internal draft policy: Creator owner ONLY. Brand and Admin strictly denied.
 */
export function assertCanAccessOfferAnalysis(
  actor: AuthenticatedActor | null | undefined,
  analysis: OwnedAnalysisScope,
): void {
  assertRole(actor, ["creator"]);
  if (analysis.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Anda tidak memiliki akses ke hasil analisis ini.",
      status: 403,
    });
  }
}

/**
 * Message visibility policy:
 * - Creator owner: can read all messages (including internal_draft and brand_visible)
 * - Brand owner: can ONLY read brand_visible messages on own offer (NEVER internal_draft)
 * - Admin: strictly DENIED message content
 */
export function assertCanReadMessage(
  actor: AuthenticatedActor | null | undefined,
  message: MessageAccessScope,
  offer: OwnedOfferScope,
): void {
  assertActiveAccount(actor);

  if (actor.role === "creator" && offer.creatorId === actor.id) {
    return;
  }

  if (
    actor.role === "brand" &&
    offer.brandId !== null &&
    offer.brandId === actor.id &&
    message.visibility === "brand_visible"
  ) {
    return;
  }

  throw new AppError({
    code: "FORBIDDEN",
    message: "Anda tidak memiliki akses ke pesan ini.",
    status: 403,
  });
}

/**
 * Creator-facing agent logs policy: Creator owner ONLY.
 * Brand is DENIED. Admin must use dedicated metadata-only endpoint/view.
 */
export function assertCanReadCreatorAgentLogs(
  actor: AuthenticatedActor | null | undefined,
  ownerCreatorId: string,
): void {
  assertRole(actor, ["creator"]);
  if (actor.id !== ownerCreatorId) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Anda tidak memiliki akses ke log agen ini.",
      status: 403,
    });
  }
}

/**
 * Approval decision policy: Creator owner ONLY. Brand & Admin strictly DENIED.
 */
export function assertCanDecideApproval(
  actor: AuthenticatedActor | null | undefined,
  approval: ApprovalAccessScope,
): void {
  assertRole(actor, ["creator"]);
  if (approval.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Hanya kreator pemilik tawaran yang dapat memutuskan persetujuan ini.",
      status: 403,
    });
  }
}

/**
 * Admin metadata-only access policy.
 */
export function assertCanReadAdminMetadata(
  actor: AuthenticatedActor | null | undefined,
): void {
  assertRole(actor, ["admin"]);
}
