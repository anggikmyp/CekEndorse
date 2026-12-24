import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { getPrivacyDataSummaryService } from "@/server/services/privacy.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator", "brand"],
    });

    const result = await getPrivacyDataSummaryService(actor);

    return apiSuccess(result, {
      requestId: ctx.requestId,
    });
  } catch (error) {
    logger.warn("GET /api/privacy/data-summary failed", {
      requestId: ctx.requestId,
      error,
    });

    return handleRouteError(error, ctx.requestId);
  }
}
