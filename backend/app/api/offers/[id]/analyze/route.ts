import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { runOfferAgentService } from "@/server/services/agent.service";
import {
  getOfferAnalysesService,
  updateOfferExtractionCorrectionsService,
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
    const result = await runOfferAgentService(actor, id, ctx.requestId);

    logger.info("Offer AI agent run completed", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: id,
      runId: result.runId,
      provider: result.metadata.provider,
      model: result.metadata.model,
      latencyMs: result.metadata.latencyMs,
      toolCallCount: result.metadata.toolCallCount,
      riskLevel: result.riskAssessment.riskLevel,
      pendingApprovalsCount: result.pendingApprovals.length,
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

    const result = await updateOfferExtractionCorrectionsService(actor, id, body);

    logger.info("Offer extraction corrected", {
      requestId: ctx.requestId,
      actorId: actor.id,
      offerId: id,
      analysisId: result.analysis.id,
    });

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/offers/[id]/analyze failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
