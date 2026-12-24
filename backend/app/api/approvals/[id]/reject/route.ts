import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { rejectApprovalService } from "@/server/services/approval.service";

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
    const rejected = await rejectApprovalService(actor, id, ctx.requestId);
    return apiSuccess(rejected, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/approvals/[id]/reject failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
