import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { listCreatorAgentLogsService } from "@/server/services/agent-log.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

    const url = new URL(request.url);
    const query = Object.fromEntries(url.searchParams.entries());

    const result = await listCreatorAgentLogsService(actor, query);

    return apiSuccess(result.items, {
      requestId: ctx.requestId,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.warn("GET /api/agent-logs failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}