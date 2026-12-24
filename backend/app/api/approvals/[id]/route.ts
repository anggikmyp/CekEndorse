import { apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  editApprovalPayloadService,
  getCreatorApprovalDetailService,
} from "@/server/services/approval.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const { id } = await context.params;
    const result = await getCreatorApprovalDetailService(actor, id);
    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/approvals/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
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

    const updated = await editApprovalPayloadService(
      actor,
      id,
      body,
      ctx.requestId,
    );
    return apiSuccess(updated, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/approvals/[id] failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
