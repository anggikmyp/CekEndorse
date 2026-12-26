import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { listDealsService } from "@/server/services/deal.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "brand"],
    });
    const url = new URL(request.url);
    const result = await listDealsService(actor, {
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      sortOrder: url.searchParams.get("sortOrder") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    return apiSuccess(
      { items: result.items },
      { requestId: ctx.requestId, pagination: result.pagination },
    );
  } catch (error) {
    logger.warn("GET /api/deals failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
