import { apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { approveApprovalService } from "@/server/services/approval.service";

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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Body JSON tidak valid.",
        status: 400,
      });
    }

    const approved = await approveApprovalService(
      actor,
      id,
      body,
      ctx.requestId,
    );
    return apiSuccess(approved, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/approvals/[id]/approve failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
