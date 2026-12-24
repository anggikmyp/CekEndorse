import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { rateCards } from "@/server/db/schema";
import type { ContentType, SavedRateCardLookup } from "@/server/tools/calculate-price";

export interface RateCardRecord {
  id: string;
  creatorId: string;
  contentType: ContentType;
  baseRate: number;
  minimumPrice: number | null;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

export async function listRateCardsByCreator(
  creatorId: string,
): Promise<RateCardRecord[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(rateCards)
    .where(eq(rateCards.creatorId, creatorId))
    .orderBy(asc(rateCards.contentType));

  return rows.map((row) => ({
    id: row.id,
    creatorId: row.creatorId,
    contentType: row.contentType as ContentType,
    baseRate: row.baseRate,
    minimumPrice: row.minimumPrice,
    currency: row.currency,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

export function buildRateCardLookup(
  records: readonly RateCardRecord[],
): SavedRateCardLookup {
  const lookup: SavedRateCardLookup = {};
  for (const record of records) {
    lookup[record.contentType] = {
      baseRate: record.baseRate,
      minimumPrice: record.minimumPrice,
    };
  }
  return lookup;
}

export async function upsertCreatorRateCard(params: {
  creatorId: string;
  contentType: ContentType;
  baseRate: number;
  minimumPrice?: number | null;
  currency?: string;
}): Promise<RateCardRecord> {
  const db = getDb();
  const now = new Date();
  const [saved] = await db
    .insert(rateCards)
    .values({
      creatorId: params.creatorId,
      contentType: params.contentType,
      baseRate: Math.round(params.baseRate),
      minimumPrice:
        params.minimumPrice !== undefined && params.minimumPrice !== null
          ? Math.round(params.minimumPrice)
          : null,
      currency: params.currency ?? "IDR",
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [rateCards.creatorId, rateCards.contentType],
      set: {
        baseRate: Math.round(params.baseRate),
        minimumPrice:
          params.minimumPrice !== undefined && params.minimumPrice !== null
            ? Math.round(params.minimumPrice)
            : null,
        currency: params.currency ?? "IDR",
        updatedAt: now,
      },
    })
    .returning();

  if (!saved) {
    throw new Error("Failed to upsert creator rate card.");
  }

  return {
    id: saved.id,
    creatorId: saved.creatorId,
    contentType: saved.contentType as ContentType,
    baseRate: saved.baseRate,
    minimumPrice: saved.minimumPrice,
    currency: saved.currency,
    createdAt: saved.createdAt,
    updatedAt: saved.updatedAt,
  };
}

export async function deleteCreatorRateCard(
  creatorId: string,
  contentType: ContentType,
): Promise<boolean> {
  const db = getDb();
  const deleted = await db
    .delete(rateCards)
    .where(
      and(
        eq(rateCards.creatorId, creatorId),
        eq(rateCards.contentType, contentType),
      ),
    )
    .returning({ id: rateCards.id });

  return deleted.length > 0;
}
