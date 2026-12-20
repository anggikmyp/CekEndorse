import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  deleteCreatorOfferService,
  getCreatorOfferDetailService,
  updateCreatorOfferService,
} from "@/server/services/offer.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;
    const detail = await getCreatorOfferDetailService(actor, id);

    return apiSuccess(detail, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/offers/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError({
        code: "VALIDATION_ERROR",
        message: "Body JSON tidak valid.",
        status: 400,
        requestId: ctx.requestId,
      });
    }

    const updated = await updateCreatorOfferService(actor, id, body);

    logger.info("Creator offer updated", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: updated.id,
    });

    return apiSuccess(updated, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/offers/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;
    const result = await deleteCreatorOfferService(actor, id, ctx.requestId);

    logger.info("Creator offer deleted", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: result.id,
    });

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("DELETE /api/offers/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
