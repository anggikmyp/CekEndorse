import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  getDealDetailService,
  updateDealService,
} from "@/server/services/deal.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "brand"],
    });
    const { id } = await context.params;
    const detail = await getDealDetailService(actor, id);

    return apiSuccess(detail, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/deals/[id] failed", {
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

    const updated = await updateDealService(actor, id, body, ctx.requestId);

    logger.info("Creator deal updated", {
      requestId: ctx.requestId,
      actorId: actor.id,
      dealId: updated.id,
      status: updated.status,
    });

    return apiSuccess(updated, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/deals/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
