import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { auditLogs, offerLinks, profiles } from "@/server/db/schema";
import type { UserRole } from "@/types/domain";

export interface OfferLinkRecord {
  id: string;
  creatorId: string;
  label: string | null;
  isActive: boolean;
  expiresAt: Date | null;
  disabledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResolvedOfferLinkRecord extends OfferLinkRecord {
  creatorDisplayName: string;
}

function mapOfferLinkRow(row: typeof offerLinks.$inferSelect): OfferLinkRecord {
  return {
    id: row.id,
    creatorId: row.creatorId,
    label: row.label,
    isActive: row.isActive,
    expiresAt: row.expiresAt,
    disabledAt: row.disabledAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createOfferLink(input: {
  creatorId: string;
  tokenHash: string;
  label?: string | null;
  expiresAt?: Date | null;
}): Promise<OfferLinkRecord> {
  const db = getDb();
  const [created] = await db
    .insert(offerLinks)
    .values({
      creatorId: input.creatorId,
      tokenHash: input.tokenHash,
      label: input.label ?? null,
      isActive: true,
      expiresAt: input.expiresAt ?? null,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to create offer link.");
  }

  return mapOfferLinkRow(created);
}

export async function listOfferLinksByCreator(
  creatorId: string,
): Promise<OfferLinkRecord[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(offerLinks)
    .where(eq(offerLinks.creatorId, creatorId))
    .orderBy(desc(offerLinks.createdAt));

  return rows.map(mapOfferLinkRow);
}

export async function findOfferLinkById(
  linkId: string,
): Promise<OfferLinkRecord | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(offerLinks)
    .where(eq(offerLinks.id, linkId))
    .limit(1);

  return row ? mapOfferLinkRow(row) : null;
}

export async function findOfferLinkByTokenHash(
  tokenHash: string,
): Promise<ResolvedOfferLinkRecord | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: offerLinks.id,
      creatorId: offerLinks.creatorId,
      label: offerLinks.label,
      isActive: offerLinks.isActive,
      expiresAt: offerLinks.expiresAt,
      disabledAt: offerLinks.disabledAt,
      createdAt: offerLinks.createdAt,
      updatedAt: offerLinks.updatedAt,
      creatorDisplayName: profiles.displayName,
    })
    .from(offerLinks)
    .innerJoin(profiles, eq(profiles.id, offerLinks.creatorId))
    .where(eq(offerLinks.tokenHash, tokenHash))
    .limit(1);

  return row ?? null;
}

export async function deactivateOfferLink(params: {
  linkId: string;
  actorId: string;
  actorRole: UserRole;
  requestId?: string;
}): Promise<OfferLinkRecord | null> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(offerLinks)
      .set({
        isActive: false,
        disabledAt: now,
        updatedAt: now,
      })
      .where(eq(offerLinks.id, params.linkId))
      .returning();

    if (!updated) {
      return null;
    }

    await tx.insert(auditLogs).values({
      actorId: params.actorId,
      actorRole: params.actorRole,
      entityType: "offer_link",
      entityId: params.linkId,
      action: "offer_link.deactivated",
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: {},
    });

    return mapOfferLinkRow(updated);
  });
}
