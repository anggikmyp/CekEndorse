import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  createCreatorOfferService,
  listCreatorOffersService,
} from "@/server/services/offer.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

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

    const offer = await createCreatorOfferService(actor, body);

    logger.info("Creator offer created", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: offer.id,
      source: offer.source,
    });

    return apiSuccess(offer, { status: 201, requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/offers failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

    const url = new URL(request.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const result = await listCreatorOffersService(actor, query);

    return apiSuccess(result.items, {
      requestId: ctx.requestId,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.warn("GET /api/offers failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
