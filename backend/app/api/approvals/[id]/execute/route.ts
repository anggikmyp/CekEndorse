import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { executeApprovedActionService } from "@/server/services/approval-execution.service";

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
    const idempotencyKey = request.headers.get("idempotency-key");
    const result = await executeApprovedActionService(
      actor,
      id,
      idempotencyKey,
      ctx.requestId,
    );

    logger.info("Approved action executed", {
      requestId: ctx.requestId,
      actorId: actor.id,
      approvalId: id,
      toolName: result.approval.toolName,
      deduplicated: result.deduplicated,
      executionRef: result.executionRef,
    });

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/approvals/[id]/execute failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
