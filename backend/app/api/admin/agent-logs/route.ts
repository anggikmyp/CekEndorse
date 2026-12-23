import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { listAdminAgentLogsService } from "@/server/services/admin-agent-log.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["admin"],
    });

    const url = new URL(request.url);
    const query = Object.fromEntries(url.searchParams.entries());

    const result = await listAdminAgentLogsService(actor, query);

    return apiSuccess(result.items, {
      requestId: ctx.requestId,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.warn("GET /api/admin/agent-logs failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}
