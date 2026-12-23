
import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { listCreatorApprovalsService } from "@/server/services/approval.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

    const approvals = await listCreatorApprovalsService(actor);

    return apiSuccess(approvals, {
      requestId: ctx.requestId,
    });
  } catch (error) {
    logger.warn("GET /api/approvals failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}
