import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor, profile } = await requireAuthenticatedSession(request);

    logger.info("Current user profile loaded", {
      requestId: ctx.requestId,
      actorId: actor.id,
      actorRole: actor.role,
    });

    return apiSuccess(
      {
        id: profile.id,
        displayName: profile.displayName,
        role: profile.role,
        status: profile.status,
        isDemo: profile.isDemo,
        createdAt: profile.createdAt.toISOString(),
        creatorProfile: profile.creatorProfile ?? null,
        brandProfile: profile.brandProfile ?? null,
      },
      { requestId: ctx.requestId },
    );
  } catch (error) {
    logger.warn("GET /api/me failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
