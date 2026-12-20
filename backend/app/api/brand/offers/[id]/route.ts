import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { getBrandOfferDetailService } from "@/server/services/brand-offer.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["brand"],
    });
    const { id } = await context.params;
    const detail = await getBrandOfferDetailService(actor, id);

    return apiSuccess(detail, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/brand/offers/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
