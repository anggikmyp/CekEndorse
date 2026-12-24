import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { events } from "@/server/db/schema";

export type CreatorEventType = "publish" | "deadline" | "reminder";

export interface CreatorEventRecord {
  id: string;
  creatorId: string;
  dealId: string | null;
  title: string;
  eventType: CreatorEventType;
  startsAt: Date;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function mapEventRow(row: typeof events.$inferSelect): CreatorEventRecord {
  return {
    id: row.id,
    creatorId: row.creatorId,
    dealId: row.dealId,
    title: row.title,
    eventType: row.eventType as CreatorEventType,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Lists calendar events strictly scoped to the owning creator (FR-07, Phase B5.2).
 */
export async function listEventsByCreator(params: {
  creatorId: string;
  from?: Date;
  to?: Date;
}): Promise<CreatorEventRecord[]> {
  const db = getDb();
  const conditions = [eq(events.creatorId, params.creatorId)];

  if (params.from) {
    conditions.push(gte(events.startsAt, params.from));
  }
  if (params.to) {
    conditions.push(lte(events.startsAt, params.to));
  }

  const rows = await db
    .select()
    .from(events)
    .where(and(...conditions))
    .orderBy(asc(events.startsAt));

  return rows.map(mapEventRow);
}

export async function createCreatorEvent(params: {
  creatorId: string;
  dealId?: string | null;
  title: string;
  eventType: CreatorEventType;
  startsAt: Date;
  endsAt?: Date | null;
}): Promise<CreatorEventRecord> {
  const db = getDb();
  const [created] = await db
    .insert(events)
    .values({
      creatorId: params.creatorId,
      dealId: params.dealId ?? null,
      title: params.title,
      eventType: params.eventType,
      startsAt: params.startsAt,
      endsAt: params.endsAt ?? null,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to insert creator event.");
  }

  return mapEventRow(created);
}
