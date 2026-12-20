import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { parseServerEnv } from "@/lib/env";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const env = parseServerEnv();

    logger.info("Health check requested", {
      requestId: ctx.requestId,
      method: ctx.method,
      path: ctx.path,
      appEnv: env.APP_ENV,
    });

    return apiSuccess(
      {
        status: "ok",
        service: "cekendorse-backend",
        environment: env.APP_ENV,
        timestamp: new Date().toISOString(),
      },
      { requestId: ctx.requestId },
    );
  } catch (error) {
    logger.error("Health check failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
