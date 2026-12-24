import { apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  deleteCreatorRateCardService,
  listCreatorRateCardsService,
  upsertCreatorRateCardService,
} from "@/server/services/pricing.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const items = await listCreatorRateCardsService(actor);
    return apiSuccess({ items }, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/rate-cards failed", { requestId: ctx.requestId, error });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function PUT(request: Request) {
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
    const saved = await upsertCreatorRateCardService(actor, body);
    return apiSuccess(saved, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("PUT /api/rate-cards failed", { requestId: ctx.requestId, error });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function DELETE(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const url = new URL(request.url);
    const contentType = url.searchParams.get("contentType") ?? "";
    const result = await deleteCreatorRateCardService(actor, contentType);
    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("DELETE /api/rate-cards failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
