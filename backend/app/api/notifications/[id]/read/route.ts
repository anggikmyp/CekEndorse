import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { markUserNotificationReadService } from "@/server/services/cron.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "brand"],
    });
    const { id } = await context.params;
    const updated = await markUserNotificationReadService(actor, id);

    return apiSuccess(updated, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PATCH /api/notifications/[id]/read failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
