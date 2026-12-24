import { apiError, apiSuccess, handleRouteError } from "@/lib/api/response";
import { requireAuthenticatedSession } from "@/server/auth/session";
import { logger } from "@/server/security/logger";
import { createRequestContext } from "@/server/security/request-context";
import { createCreatorApprovalService } from "@/server/services/approval-creation.service";
import { listCreatorApprovalsService } from "@/server/services/approval.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ctx = createRequestContext(request);

  try {
    const { actor } = await requireAuthenticatedSession(request, {
      allowedRoles: ["creator"],
    });
    const url = new URL(request.url);
    const result = await listCreatorApprovalsService(actor, {
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      offerId: url.searchParams.get("offerId") ?? undefined,
    });

    return apiSuccess(
      { items: result.items },
      { requestId: ctx.requestId, pagination: result.pagination },
    );
  } catch (error) {
    logger.warn("GET /api/approvals failed", {
      requestId: ctx.requestId,
      error,
    });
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
      return apiError({
        code: "VALIDATION_ERROR",
        message: "Body JSON tidak valid.",
        status: 400,
        requestId: ctx.requestId,
      });
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return apiError({
        code: "VALIDATION_ERROR",
        message: "Body harus berupa objek JSON.",
        status: 400,
        requestId: ctx.requestId,
      });
    }

    const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
    if (
      !idempotencyKey ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 128
    ) {
      return apiError({
        code: "VALIDATION_ERROR",
        message:
          "Header Idempotency-Key wajib diisi dengan panjang 8–128 karakter.",
        status: 400,
        requestId: ctx.requestId,
      });
    }

    const result = await createCreatorApprovalService({
      actor,
      payload: {
        ...body,
        idempotencyKey,
      },
      requestId: ctx.requestId,
    });

    logger.info("Creator approval created", {
      requestId: ctx.requestId,
      actorId: actor.id,
      approvalId: result.id,
      offerId: result.offerId,
      toolName: result.toolName,
    });

    return apiSuccess(result, {
      status: 201,
      requestId: ctx.requestId,
    });
  } catch (error) {
    logger.warn("POST /api/approvals failed", {
      requestId: ctx.requestId,
      error,
    });
    return handleRouteError(error, ctx.requestId);
  }
}
