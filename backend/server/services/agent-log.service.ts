import "server-only";
import { AppError } from "@/lib/api/response";
import { uuidParamSchema } from "@/lib/validations/offers";
import {
  buildPaginationMeta,
  paginationQuerySchema,
  type PaginationMeta,
} from "@/lib/validations/pagination";
import {
  assertCanReadCreatorAgentLogs,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  listCreatorAgentLogs,
  type CreatorAgentLogItem,
  type CreatorAgentRunItem,
} from "@/server/repositories/agent-log.repository";

export interface AgentLogServiceDependencies {
  listCreatorAgentLogs: typeof listCreatorAgentLogs;
}

const defaultDeps: AgentLogServiceDependencies = {
  listCreatorAgentLogs,
};

export async function getCreatorAgentLogsService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: AgentLogServiceDependencies = defaultDeps,
): Promise<{
  items: CreatorAgentLogItem[];
  runs: CreatorAgentRunItem[];
  pagination: PaginationMeta;
}> {
  assertRole(actor, ["creator"]);
  assertCanReadCreatorAgentLogs(actor, actor.id);

  const parsedPagination = paginationQuerySchema.safeParse(rawQuery);
  if (!parsedPagination.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter pagination log agen tidak valid.",
      status: 400,
    });
  }

  let offerId: string | undefined;
  if (typeof rawQuery.offerId === "string" && rawQuery.offerId.trim().length > 0) {
    const parsedOffer = uuidParamSchema.safeParse(rawQuery.offerId);
    if (!parsedOffer.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Parameter offerId tidak valid.",
        status: 400,
      });
    }
    offerId = parsedOffer.data;
  }

  const { page, limit } = parsedPagination.data;
  const result = await deps.listCreatorAgentLogs({
    creatorId: actor.id,
    offerId,
    page,
    limit,
  });

  return {
    items: result.items,
    runs: result.runs,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}
