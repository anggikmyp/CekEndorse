
import "server-only";

import { and, desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  approvalEvents,
  approvals,
  auditLogs,
} from "@/server/db/schema";

export type ApprovalRecord = typeof approvals.$inferSelect;

export async function listApprovalsByCreator(
  creatorId: string,
): Promise<ApprovalRecord[]> {
  const db = getDb();

  return db
    .select()
    .from(approvals)
    .where(eq(approvals.creatorId, creatorId))
    .orderBy(desc(approvals.createdAt));
}

export async function findApprovalById(
  approvalId: string,
): Promise<ApprovalRecord | null> {
  const db = getDb();

  const [approval] = await db
    .select()
    .from(approvals)
    .where(eq(approvals.id, approvalId))
    .limit(1);

  return approval ?? null;
}

export async function decideCreatorApproval(params: {
  approvalId: string;
  creatorId: string;
  payloadHash: string;
  decision: "approved" | "rejected";
  requestId?: string;
}): Promise<ApprovalRecord | null> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(approvals)
      .set({
        status: params.decision,
        ...(params.decision === "approved"
          ? { approvedAt: now }
          : {}),
        updatedAt: now,
      })
      .where(
        and(
          eq(approvals.id, params.approvalId),
          eq(approvals.creatorId, params.creatorId),
          eq(approvals.status, "awaiting_approval"),
          eq(approvals.payloadHash, params.payloadHash),
          gt(approvals.expiresAt, now),
        ),
      )
      .returning();

    if (!updated) {
      return null;
    }

    await tx.insert(approvalEvents).values({
      approvalId: updated.id,
      actorId: params.creatorId,
      eventType: params.decision,
      payloadHash: params.payloadHash,
    });

    await tx.insert(auditLogs).values({
      actorId: params.creatorId,
      actorRole: "creator",
      entityType: "approval",
      entityId: updated.id,
      action: `approval.${params.decision}`,
      outcome: "success",
      requestId: params.requestId ?? null,
      metadata: {
        offerId: updated.offerId,
        toolName: updated.toolName,
      },
    });

    return updated;
  });
}
