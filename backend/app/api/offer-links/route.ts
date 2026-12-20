import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  createCreatorOfferLinkService,
  listCreatorOfferLinksService,
} from "@/server/services/offer-link.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

    let body: unknown = {};
    const contentLength = request.headers.get("content-length");
    if (contentLength && Number(contentLength) > 0) {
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
    }

    const created = await createCreatorOfferLinkService(actor, body);

    logger.info("Creator offer link created", {
      requestId: ctx.requestId,
      actorId: actor.id,
      linkId: created.link.id,
    });

    return apiSuccess(created, { status: 201, requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/offer-links failed", {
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
    const links = await listCreatorOfferLinksService(actor);

    return apiSuccess(links, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/offer-links failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
