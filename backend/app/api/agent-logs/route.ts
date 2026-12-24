import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { getCreatorAgentLogsService } from "@/server/services/agent-log.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const url = new URL(request.url);
    const result = await getCreatorAgentLogsService(actor, {
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      offerId: url.searchParams.get("offerId") ?? undefined,
    });

    return apiSuccess(
      { items: result.items, runs: result.runs },
      {
        requestId: ctx.requestId,
        pagination: result.pagination,
      },
    );
  } catch (error) {
    logger.warn("GET /api/agent-logs failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
