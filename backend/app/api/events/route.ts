import { apiSuccess, AppError, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  createCreatorEventService,
  listCreatorEventsService,
} from "@/server/services/pricing.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const items = await listCreatorEventsService(actor);
    return apiSuccess({ items }, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn("GET /api/events failed", { requestId: ctx.requestId, error });
    return handleRouteError(error, ctx.requestId);
  }
}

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
    const created = await createCreatorEventService(actor, body);
    return apiSuccess(created, { status: 201, requestId: ctx.requestId });
  } catch (error) {
    logger.warn("POST /api/events failed", { requestId: ctx.requestId, error });
    return handleRouteError(error, ctx.requestId);
  }
}
