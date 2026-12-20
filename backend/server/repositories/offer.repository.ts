import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getOffset } from "@/lib/validations/pagination";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  messages,
  offerAnalyses,
  offers,
} from "@/server/db/schema";
import type { BrandResponse, OfferSource, OfferStatus, RiskLevel } from "@/types/domain";

export interface OfferRecord {
  id: string;
  creatorId: string;
  brandId: string | null;
  offerLinkId: string | null;
  source: OfferSource;
  sourcePlatform: string | null;
  rawText: string | null;
  brandName: string | null;
  budgetAmount: number | null;
  budgetCurrency: string;
  status: OfferStatus;
  riskLevel: RiskLevel | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BrandSafeOfferSummary {
  id: string;
  brandName: string | null;
  budgetAmount: number | null;
  budgetCurrency: string;
  status: OfferStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OfferMessageRecord {
  id: string;
  offerId: string;
  senderId: string | null;
  senderRole: "creator" | "brand";
  body: string;
  visibility: "internal_draft" | "brand_visible";
  brandResponseDecision: BrandResponse | null;
  createdAt: Date;
}

export interface OfferAnalysisSummary {
  id: string;
  offerId: string;
  extractedData: unknown;
  riskFlags: unknown;
  recommendedPlan: string | null;
  draftReply: string | null;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  schemaVersion: string;
  createdAt: Date;
}

function mapOfferRow(row: typeof offers.$inferSelect): OfferRecord {
  return {
    id: row.id,
    creatorId: row.creatorId,
    brandId: row.brandId,
    offerLinkId: row.offerLinkId,
    source: row.source as OfferSource,
    sourcePlatform: row.sourcePlatform,
    rawText: row.rawText,
    brandName: row.brandName,
    budgetAmount: row.budgetAmount,
    budgetCurrency: row.budgetCurrency,
    status: row.status as OfferStatus,
    riskLevel: row.riskLevel as RiskLevel | null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createOffer(input: {
  creatorId: string;
  brandId?: string | null;
  offerLinkId?: string | null;
  source: OfferSource;
  sourcePlatform?: string | null;
  rawText: string;
  brandName?: string | null;
  budgetAmount?: number | null;
  budgetCurrency?: string;
  idempotencyKey?: string | null;
}): Promise<OfferRecord> {
  const db = getDb();
  const [created] = await db
    .insert(offers)
    .values({
      creatorId: input.creatorId,
      brandId: input.brandId ?? null,
      offerLinkId: input.offerLinkId ?? null,
      source: input.source,
      sourcePlatform: input.sourcePlatform ?? null,
      rawText: input.rawText,
      brandName: input.brandName ?? null,
      budgetAmount: input.budgetAmount ?? null,
      budgetCurrency: input.budgetCurrency ?? "IDR",
      idempotencyKey: input.idempotencyKey ?? null,
      status: "submitted",
    })
    .returning();

  if (!created) {
    throw new Error("Failed to insert offer.");
  }

  return mapOfferRow(created);
}

export async function findBrandOfferByIdempotencyKey(
  brandId: string,
  idempotencyKey: string,
): Promise<BrandSafeOfferSummary | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: offers.id,
      brandName: offers.brandName,
      budgetAmount: offers.budgetAmount,
      budgetCurrency: offers.budgetCurrency,
      status: offers.status,
      createdAt: offers.createdAt,
      updatedAt: offers.updatedAt,
    })
    .from(offers)
    .where(
      and(
        eq(offers.brandId, brandId),
        eq(offers.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);

  return row ? { ...row, status: row.status as OfferStatus } : null;
}

export async function listOffersByCreator(params: {
  creatorId: string;
  page: number;
  limit: number;
  sortOrder: "asc" | "desc";
  status?: OfferStatus;
}): Promise<{ items: OfferRecord[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);
  const whereClause = params.status
    ? and(
        eq(offers.creatorId, params.creatorId),
        eq(offers.status, params.status),
      )
    : eq(offers.creatorId, params.creatorId);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(offers)
    .where(whereClause);

  const orderClause =
    params.sortOrder === "asc" ? asc(offers.createdAt) : desc(offers.createdAt);

  const rows = await db
    .select()
    .from(offers)
    .where(whereClause)
    .orderBy(orderClause)
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map(mapOfferRow),
    total: countRow?.count ?? 0,
  };
}

export async function findOfferById(offerId: string): Promise<OfferRecord | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(offers)
    .where(eq(offers.id, offerId))
    .limit(1);

  return row ? mapOfferRow(row) : null;
}

export async function findOfferMessages(
  offerId: string,
  options?: { brandVisibleOnly?: boolean },
): Promise<OfferMessageRecord[]> {
  const db = getDb();
  const whereClause = options?.brandVisibleOnly
    ? and(
        eq(messages.offerId, offerId),
        eq(messages.visibility, "brand_visible"),
      )
    : eq(messages.offerId, offerId);

  const rows = await db
    .select({
      id: messages.id,
      offerId: messages.offerId,
      senderId: messages.senderId,
      senderRole: messages.senderRole,
      body: messages.body,
      visibility: messages.visibility,
      brandResponseDecision: messages.brandResponseDecision,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(whereClause)
    .orderBy(asc(messages.createdAt));

  return rows.map((row) => ({
    ...row,
    senderRole: row.senderRole as "creator" | "brand",
    visibility: row.visibility as "internal_draft" | "brand_visible",
    brandResponseDecision: row.brandResponseDecision as BrandResponse | null,
  }));
}

export async function findLatestOfferAnalysis(
  offerId: string,
): Promise<OfferAnalysisSummary | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: offerAnalyses.id,
      offerId: offerAnalyses.offerId,
      extractedData: offerAnalyses.extractedData,
      riskFlags: offerAnalyses.riskFlags,
      recommendedPlan: offerAnalyses.recommendedPlan,
      draftReply: offerAnalyses.draftReply,
      modelProvider: offerAnalyses.modelProvider,
      modelName: offerAnalyses.modelName,
      promptVersion: offerAnalyses.promptVersion,
      schemaVersion: offerAnalyses.schemaVersion,
      createdAt: offerAnalyses.createdAt,
    })
    .from(offerAnalyses)
    .where(eq(offerAnalyses.offerId, offerId))
    .orderBy(desc(offerAnalyses.createdAt))
    .limit(1);

  return row ?? null;
}

export async function updateCreatorOwnedOffer(
  offerId: string,
  creatorId: string,
  patch: {
    brandName?: string | null;
    budgetAmount?: number | null;
    budgetCurrency?: string;
    sourcePlatform?: string | null;
    status?: OfferStatus;
    rawText?: string | null;
  },
): Promise<OfferRecord | null> {
  const db = getDb();
  const [updated] = await db
    .update(offers)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(and(eq(offers.id, offerId), eq(offers.creatorId, creatorId)))
    .returning();

  return updated ? mapOfferRow(updated) : null;
}

export async function deleteCreatorOwnedOffer(params: {
  offerId: string;
  creatorId: string;
  requestId?: string;
}): Promise<boolean> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(offers)
      .where(
        and(eq(offers.id, params.offerId), eq(offers.creatorId, params.creatorId)),
      )
      .returning({ id: offers.id });

    if (deleted.length === 0) {
      return false;
    }

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "offer",
      entityId: params.offerId,
      action: "offer.deleted",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: {},
    });

    return true;
  });
}

/**
 * Brand-scoped list query selecting ONLY brand-safe columns (FR-20).
 * Never exposes creator rawText notes, riskLevel, rate cards, drafts, or agent logs.
 */
export async function listOffersByBrand(params: {
  brandId: string;
  page: number;
  limit: number;
  sortOrder: "asc" | "desc";
}): Promise<{ items: BrandSafeOfferSummary[]; total: number }> {
  const db = getDb();
  const offset = getOffset(params.page, params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(offers)
    .where(eq(offers.brandId, params.brandId));

  const orderClause =
    params.sortOrder === "asc" ? asc(offers.createdAt) : desc(offers.createdAt);

  const rows = await db
    .select({
      id: offers.id,
      brandName: offers.brandName,
      budgetAmount: offers.budgetAmount,
      budgetCurrency: offers.budgetCurrency,
      status: offers.status,
      createdAt: offers.createdAt,
      updatedAt: offers.updatedAt,
    })
    .from(offers)
    .where(eq(offers.brandId, params.brandId))
    .orderBy(orderClause)
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((row) => ({
      ...row,
      status: row.status as OfferStatus,
    })),
    total: countRow?.count ?? 0,
  };
}

export async function recordBrandOfferResponse(params: {
  offerId: string;
  brandId: string;
  decision: BrandResponse;
  messageBody: string;
  nextStatus: OfferStatus;
  requestId?: string;
}): Promise<{
  offer: BrandSafeOfferSummary;
  message: OfferMessageRecord;
}> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [updatedOffer] = await tx
      .update(offers)
      .set({
        status: params.nextStatus,
        updatedAt: new Date(),
      })
      .where(and(eq(offers.id, params.offerId), eq(offers.brandId, params.brandId)))
      .returning({
        id: offers.id,
        brandName: offers.brandName,
        budgetAmount: offers.budgetAmount,
        budgetCurrency: offers.budgetCurrency,
        status: offers.status,
        createdAt: offers.createdAt,
        updatedAt: offers.updatedAt,
      });

    if (!updatedOffer) {
      throw new Error("Offer not found during brand response update.");
    }

    const [createdMessage] = await tx
      .insert(messages)
      .values({
        offerId: params.offerId,
        senderId: params.brandId,
        senderRole: "brand",
        body: params.messageBody,
        visibility: "brand_visible",
        brandResponseDecision: params.decision,
      })
      .returning({
        id: messages.id,
        offerId: messages.offerId,
        senderId: messages.senderId,
        senderRole: messages.senderRole,
        body: messages.body,
        visibility: messages.visibility,
        brandResponseDecision: messages.brandResponseDecision,
        createdAt: messages.createdAt,
      });

    if (!createdMessage) {
      throw new Error("Failed to insert brand response message.");
    }

    await tx.insert(auditLogs).values({
      actorId: params.brandId,
      actorRole: "brand",
      entityType: "offer",
      entityId: params.offerId,
      action: `brand.responded.${params.decision}`,
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: { nextStatus: params.nextStatus },
    });

    return {
      offer: {
        ...updatedOffer,
        status: updatedOffer.status as OfferStatus,
      },
      message: {
        ...createdMessage,
        senderRole: createdMessage.senderRole as "creator" | "brand",
        visibility: createdMessage.visibility as "internal_draft" | "brand_visible",
        brandResponseDecision:
          createdMessage.brandResponseDecision as BrandResponse | null,
      },
    };
  });
}
