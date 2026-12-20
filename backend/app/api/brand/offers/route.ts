import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  listBrandOffersService,
  submitBrandOfferService,
} from "@/server/services/brand-offer.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["brand"],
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

    const idempotencyKey = request.headers.get("idempotency-key");
    const result = await submitBrandOfferService(actor, body, idempotencyKey);

    logger.info("Brand offer submitted via offer link", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: result.offer.id,
      deduplicated: result.deduplicated,
    });

    return apiSuccess(result.offer, {
      status: result.deduplicated ? 200 : 201,
      requestId: ctx.requestId,
    });
  } catch (error) {
    logger.warn("POST /api/brand/offers failed", {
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
      allowedRoles: ["brand"],
    });

    const url = new URL(request.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const result = await listBrandOffersService(actor, query);

    return apiSuccess(result.items, {
      requestId: ctx.requestId,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.warn("GET /api/brand/offers failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
