import "server-only";
import { AppError } from "@/lib/api/response";
import {
  canTransitionDealStatus,
  listDealsQuerySchema,
  updateDealSchema,
} from "@/lib/validations/deals";
import { uuidParamSchema } from "@/lib/validations/offers";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/validations/pagination";
import { assertRole, type AuthenticatedActor } from "@/server/policies/rbac";
import {
  findDealById,
  listDealsByBrand,
  listDealsByCreator,
  listDealStatusHistory,
  updateDealRecord,
  type DealRecord,
  type DealStatusHistoryItem,
} from "@/server/repositories/deal.repository";

export interface DealServiceDependencies {
  listDealsByCreator: typeof listDealsByCreator;
  listDealsByBrand: typeof listDealsByBrand;
  findDealById: typeof findDealById;
  listDealStatusHistory: typeof listDealStatusHistory;
  updateDealRecord: typeof updateDealRecord;
}

const defaultDeps: DealServiceDependencies = {
  listDealsByCreator,
  listDealsByBrand,
  findDealById,
  listDealStatusHistory,
  updateDealRecord,
};

function assertCanReadDeal(actor: AuthenticatedActor, deal: DealRecord): void {
  if (actor.role === "creator" && deal.creatorId === actor.id) {
    return;
  }
  if (actor.role === "brand" && deal.brandId !== null && deal.brandId === actor.id) {
    return;
  }
  throw new AppError({
    code: "FORBIDDEN",
    message: "Anda tidak memiliki akses ke deal ini.",
    status: 403,
  });
}

export async function listDealsService(
  actor: AuthenticatedActor | null | undefined,
  rawQuery: Record<string, unknown>,
  deps: DealServiceDependencies = defaultDeps,
): Promise<{ items: DealRecord[]; pagination: PaginationMeta }> {
  assertRole(actor, ["creator", "brand"]);

  const parsed = listDealsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Parameter daftar deal tidak valid.",
      status: 400,
      details: { fieldErrors: parsed.error.flatten().fieldErrors },
    });
  }

  const { page, limit, sortOrder, status } = parsed.data;
  const result =
    actor.role === "creator"
      ? await deps.listDealsByCreator({
          creatorId: actor.id,
          status,
          page,
          limit,
          sortOrder,
        })
      : await deps.listDealsByBrand({
          brandId: actor.id,
          status,
          page,
          limit,
          sortOrder,
        });

  return {
    items: result.items,
    pagination: buildPaginationMeta(page, limit, result.total),
  };
}

export async function getDealDetailService(
  actor: AuthenticatedActor | null | undefined,
  rawDealId: string,
  deps: DealServiceDependencies = defaultDeps,
): Promise<{ deal: DealRecord; history: DealStatusHistoryItem[] }> {
  assertRole(actor, ["creator", "brand"]);

  const parsedId = uuidParamSchema.safeParse(rawDealId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID deal tidak valid.",
      status: 400,
    });
  }

  const deal = await deps.findDealById(parsedId.data);
  if (!deal) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data deal tidak ditemukan.",
      status: 404,
    });
  }

  assertCanReadDeal(actor, deal);
  const history = await deps.listDealStatusHistory(deal.id);
  return { deal, history };
}

export async function updateDealService(
  actor: AuthenticatedActor | null | undefined,
  rawDealId: string,
  rawInput: unknown,
  requestId?: string,
  deps: DealServiceDependencies = defaultDeps,
): Promise<DealRecord> {
  assertRole(actor, ["creator"]);

  const parsedId = uuidParamSchema.safeParse(rawDealId);
  if (!parsedId.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "ID deal tidak valid.",
      status: 400,
    });
  }

  const parsedBody = updateDealSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data pembaruan deal tidak valid.",
      status: 400,
      details: { fieldErrors: parsedBody.error.flatten().fieldErrors },
    });
  }

  const existing = await deps.findDealById(parsedId.data);
  if (!existing) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data deal tidak ditemukan.",
      status: 404,
    });
  }

  if (existing.creatorId !== actor.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Hanya kreator pemilik yang dapat memperbarui deal ini.",
      status: 403,
    });
  }

  const input = parsedBody.data;
  const isStatusChange =
    input.status !== undefined && input.status !== existing.status;

  if (
    isStatusChange &&
    input.status !== undefined &&
    !canTransitionDealStatus(existing.status, input.status)
  ) {
    throw new AppError({
      code: "CONFLICT",
      message: `Status deal tidak dapat diubah dari '${existing.status}' ke '${input.status}'.`,
      status: 409,
    });
  }

  const publishDate =
    input.publishDate === undefined
      ? undefined
      : input.publishDate === null
        ? null
        : new Date(input.publishDate);

  const deadline =
    input.deadline === undefined
      ? undefined
      : input.deadline === null
        ? null
        : new Date(input.deadline);

  const updated = await deps.updateDealRecord({
    dealId: existing.id,
    creatorId: actor.id,
    previousStatus: existing.status,
    nextStatus: isStatusChange ? input.status : undefined,
    usageRights: input.usageRights,
    revisions: input.revisions,
    publishDate,
    deadline,
    requestId,
  });

  if (!updated) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Data deal tidak ditemukan atau bukan milik Anda.",
      status: 404,
    });
  }

  return updated;
}
