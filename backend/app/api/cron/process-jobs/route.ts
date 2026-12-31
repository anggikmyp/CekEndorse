import { apiSuccess, handleRouteError } from "@/lib/api/response";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import {
  processDueScheduledJobsService,
  verifyCronSecret,
} from "@/server/services/cron.service";

export const dynamic = "force-dynamic";

async function handleCronRun(request: Request, method: "GET" | "POST") {
  const ctx = createRequestContext(request);

  try {
    verifyCronSecret(request);
    const result = await processDueScheduledJobsService();

    logger.info("Scheduled cron job batch processed", {
      requestId: ctx.requestId,
      method,
      claimed: result.claimed,
      succeeded: result.succeeded,
      retried: result.retried,
      failed: result.failed,
    });

    return apiSuccess(result, { requestId: ctx.requestId });
  } catch (error) {
    logger.warn(`${method} /api/cron/process-jobs failed`, {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}

export async function GET(request: Request) {
  return handleCronRun(request, "GET");
}

export async function POST(request: Request) {
  return handleCronRun(request, "POST");
}
