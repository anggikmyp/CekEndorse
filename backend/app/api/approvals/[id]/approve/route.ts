
import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { approveCreatorApprovalService } from "@/server/services/approval.service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(
  request: Request,
  context: RouteContext,
) {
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

    const approval = await approveCreatorApprovalService({
      actor,
      approvalId: id,
      payload: body,
      requestId: ctx.requestId,
    });

    logger.info("Creator approval approved", {
      requestId: ctx.requestId,
      actorId: actor.id,
      approvalId: approval.id,
    });

    return apiSuccess(approval, {
      requestId: ctx.requestId,
    });
  } catch (error) {
    logger.warn("POST /api/approvals/[id]/approve failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}
