import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { deactivateOfferLinkService } from "@/server/services/offer-link.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "admin"],
    });
    const { id } = await context.params;
    const updated = await deactivateOfferLinkService(actor, id, ctx.requestId);

    logger.info("Offer link deactivated", {
      requestId: ctx.requestId,
      actorId: actor.id,
      actorRole: actor.role,
      linkId: updated.id,
    });

    return apiSuccess(updated, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/offer-links/[id]/deactivate failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
