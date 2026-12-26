import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import { getDb } from "@/server/db/client";
import { auditLogs, deals, offers } from "@/server/db/schema";
import type { DealStatus } from "@/types/domain";

export interface DealRecord {
  id: string;
  offerId: string;
  creatorId: string;
  brandId: string | null;
  brandName: string | null;
  finalPrice: number;
  currency: string;
  usageRights: string | null;
  revisions: number;
  publishDate: Date | null;
  deadline: Date | null;
  status: DealStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface DealStatusHistoryItem {
  id: string;
  action: string;
  actorRole: string;
  fromStatus: string | null;
  toStatus: string | null;
  createdAt: Date;
}

function mapDealRow(row: {
  id: string;
  offerId: string;
  creatorId: string;
  brandId: string | null;
  brandName: string | null;
  finalPrice: number;
  currency: string;
  usageRights: string | null;
  revisions: number;
  publishDate: Date | null;
  deadline: Date | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): DealRecord {
  return {
    id: row.id,
    offerId: row.offerId,
    creatorId: row.creatorId,
    brandId: row.brandId,
    brandName: row.brandName,
    finalPrice: row.finalPrice,
    currency: row.currency,
    usageRights: row.usageRights,
    revisions: row.revisions,
    publishDate: row.publishDate,
    deadline: row.deadline,
    status: row.status as DealStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function listDealsByWhere(params: {
  whereClause: ReturnType<typeof and> | ReturnType<typeof eq>;
  page: number;
  limit: number;
  sortOrder: "asc" | "desc";
}): Promise<{ items: DealRecord[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(deals)
    .where(params.whereClause);

  const orderClause =
    params.sortOrder === "asc" ? asc(deals.createdAt) : desc(deals.createdAt);

  const rows = await db
    .select({
      id: deals.id,
      offerId: deals.offerId,
      creatorId: deals.creatorId,
      brandId: deals.brandId,
      brandName: offers.brandName,
      finalPrice: deals.finalPrice,
      currency: deals.currency,
      usageRights: deals.usageRights,
      revisions: deals.revisions,
      publishDate: deals.publishDate,
      deadline: deals.deadline,
      status: deals.status,
      createdAt: deals.createdAt,
      updatedAt: deals.updatedAt,
    })
    .from(deals)
    .leftJoin(offers, eq(deals.offerId, offers.id))
    .where(params.whereClause)
    .orderBy(orderClause)
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map(mapDealRow),
    total: countRow?.count ?? 0,
  };
}

export async function listDealsByCreator(params: {
  creatorId: string;
  status?: DealStatus;
  page: number;
  limit: number;
  sortOrder: "asc" | "desc";
}): Promise<{ items: DealRecord[]; total: number }> {
  const whereClause = params.status
    ? and(eq(deals.creatorId, params.creatorId), eq(deals.status, params.status))
    : eq(deals.creatorId, params.creatorId);

  return listDealsByWhere({
    whereClause,
    page: params.page,
    limit: params.limit,
    sortOrder: params.sortOrder,
  });
}

export async function listDealsByBrand(params: {
  brandId: string;
  status?: DealStatus;
  page: number;
  limit: number;
  sortOrder: "asc" | "desc";
}): Promise<{ items: DealRecord[]; total: number }> {
  const whereClause = params.status
    ? and(eq(deals.brandId, params.brandId), eq(deals.status, params.status))
    : eq(deals.brandId, params.brandId);

  return listDealsByWhere({
    whereClause,
    page: params.page,
    limit: params.limit,
    sortOrder: params.sortOrder,
  });
}

export async function findDealById(dealId: string): Promise<DealRecord | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: deals.id,
      offerId: deals.offerId,
      creatorId: deals.creatorId,
      brandId: deals.brandId,
      brandName: offers.brandName,
      finalPrice: deals.finalPrice,
      currency: deals.currency,
      usageRights: deals.usageRights,
      revisions: deals.revisions,
      publishDate: deals.publishDate,
      deadline: deals.deadline,
      status: deals.status,
      createdAt: deals.createdAt,
      updatedAt: deals.updatedAt,
    })
    .from(deals)
    .leftJoin(offers, eq(deals.offerId, offers.id))
    .where(eq(deals.id, dealId))
    .limit(1);

  return row ? mapDealRow(row) : null;
}

export async function listDealStatusHistory(
  dealId: string,
): Promise<DealStatusHistoryItem[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      actorRole: auditLogs.actorRole,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityType, "deal"), eq(auditLogs.entityId, dealId)))
    .orderBy(asc(auditLogs.createdAt));

  return rows.map((row) => {
    const meta =
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {};
    return {
      id: row.id,
      action: row.action,
      actorRole: row.actorRole,
      fromStatus: typeof meta.fromStatus === "string" ? meta.fromStatus : null,
      toStatus: typeof meta.toStatus === "string" ? meta.toStatus : null,
      createdAt: row.createdAt,
    };
  });
}

export async function updateDealRecord(params: {
  dealId: string;
  creatorId: string;
  previousStatus: DealStatus;
  nextStatus?: DealStatus;
  usageRights?: string | null;
  revisions?: number;
  publishDate?: Date | null;
  deadline?: Date | null;
  requestId?: string;
}): Promise<DealRecord | null> {
  const db = getDb();
  const now = new Date();

  const updatedDealId = await db.transaction(async (tx) => {
    const updates: Partial<typeof deals.$inferInsert> = {
      updatedAt: now,
    };

    if (params.nextStatus !== undefined) {
      updates.status = params.nextStatus;
    }
    if (params.usageRights !== undefined) {
      updates.usageRights = params.usageRights;
    }
    if (params.revisions !== undefined) {
      updates.revisions = params.revisions;
    }
    if (params.publishDate !== undefined) {
      updates.publishDate = params.publishDate;
    }
    if (params.deadline !== undefined) {
      updates.deadline = params.deadline;
    }

    const [updated] = await tx
      .update(deals)
      .set(updates)
      .where(and(eq(deals.id, params.dealId), eq(deals.creatorId, params.creatorId)))
      .returning({ id: deals.id, offerId: deals.offerId });

    if (!updated) {
      return null;
    }

    if (params.nextStatus !== undefined) {
      await tx
        .update(offers)
        .set({ status: params.nextStatus, updatedAt: now })
        .where(
          and(eq(offers.id, updated.offerId), eq(offers.creatorId, params.creatorId)),
        );
    }

    const updatedFields = Object.keys(updates).filter((k) => k !== "updatedAt");
    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "deal",
      entityId: updated.id,
      action: params.nextStatus !== undefined ? "deal.status_updated" : "deal.updated",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata:
        params.nextStatus !== undefined
          ? {
              fromStatus: params.previousStatus,
              toStatus: params.nextStatus,
              updatedFields,
            }
          : { updatedFields },
    });

    return updated.id;
  });

  if (!updatedDealId) {
    return null;
  }

  return findDealById(updatedDealId);
}
