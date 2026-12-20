import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  getOfferAnalysesService,
  runOfferExtractionService,
} from "@/server/services/extraction.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;
    const result = await runOfferExtractionService(actor, id, ctx.requestId);

    logger.info("Offer extraction completed", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: id,
      runId: result.runId,
      provider: result.metadata.provider,
      model: result.metadata.model,
      latencyMs: result.metadata.latencyMs,
      retriedForValidation: result.metadata.retriedForValidation,
    });

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/offers/[id]/analyze failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;
    const result = await getOfferAnalysesService(actor, id);

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/offers/[id]/analyze failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
