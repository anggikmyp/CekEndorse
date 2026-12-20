import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { registerPublicAccount } from "@/server/services/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = createRequestContext(request);

  try {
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

    const { profile } = await registerPublicAccount(body);

    logger.info("Public account registered", {
      requestId: ctx.requestId,
      actorId: profile.id,
      actorRole: profile.role,
    });

    return apiSuccess(
      {
        id: profile.id,
        displayName: profile.displayName,
        role: profile.role,
        status: profile.status,
        creatorProfile: profile.creatorProfile ?? null,
        brandProfile: profile.brandProfile ?? null,
      },
      { status: 201, requestId: ctx.requestId },
    );
  } catch (error) {
    logger.warn("Public registration rejected or failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
