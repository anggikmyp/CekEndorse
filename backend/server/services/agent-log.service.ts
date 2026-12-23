import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/api/response";
import {
  buildPaginationMeta,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import {
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import { listCreatorAgentLogs } from "@/server/repositories/agent-log.repository";

const listAgentLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export async function listCreatorAgentLogsService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
): Promise<{
  items: Awaited<ReturnType<typeof listCreatorAgentLogs>>["items"];
  pagination: PaginationMeta;
}> {
  assertRole(actor, ["creator"]);

  const parsed = listAgentLogsQuerySchema.safeParse(rawQuery);

  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter query tidak valid.",
      status: 400,
      details: {
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
    });
  }

  const { page, limit } = parsed.data;

  const result = await listCreatorAgentLogs({
    creatorId: actor.id,
    page,
    limit,
  });

  return {
    items: result.items,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}