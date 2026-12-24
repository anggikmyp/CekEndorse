import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { deleteAccountService } from "@/server/services/account-deletion.service";

export const dynamic = "force-dynamic";

export async function DELETE(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "brand"],
    });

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

    const result = await deleteAccountService(actor, body);

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("DELETE /api/account failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}
