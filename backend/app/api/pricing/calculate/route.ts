import { apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { calculateCreatorPriceService } from "@/server/services/pricing.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });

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

    const result = await calculateCreatorPriceService(actor, body);
    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/pricing/calculate failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
