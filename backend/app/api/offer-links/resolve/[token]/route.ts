import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { resolvePublicOfferLinkService } from "@/server/services/offer-link.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ token: string }>;
};

function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
  return ip.slice(0, 64);
}

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { token } = await context.params;
    const resolved = await resolvePublicOfferLinkService(
      token,
      getClientKey(request),
    );

    return apiSuccess(resolved, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/offer-links/resolve/[token] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
