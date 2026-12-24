import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { offers } from "./offers";
import { creatorProfiles, profiles } from "./users";

export const approvals = pgTable(
  "approvals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    requestedBy: text("requested_by").notNull().default("agent"),
    toolName: text("tool_name").notNull(),
    toolTier: integer("tool_tier").notNull(),
    payloadSnapshot: jsonb("payload_snapshot").notNull(),
    payloadHash: text("payload_hash").notNull(),
    status: text("status").notNull().default("awaiting_approval"),
    idempotencyKey: text("idempotency_key").notNull(),
    executionIdempotencyKey: text("execution_idempotency_key"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    executedAt: timestamp("executed_at", { withTimezone: true }),
    executionRef: text("execution_ref"),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("approvals_idempotency_key_uidx").on(table.idempotencyKey),
    uniqueIndex("approvals_execution_idempotency_key_uidx").on(
  table.executionIdempotencyKey,
),
    check("approvals_tool_tier_check", sql`${table.toolTier} in (1, 2)`),
    check(
      "approvals_status_check",
      sql`${table.status} in ('awaiting_approval', 'approved', 'rejected', 'expired', 'executing', 'succeeded', 'failed')`,
    ),
    index("approvals_status_expires_idx").on(table.status, table.expiresAt),
    index("approvals_creator_status_idx").on(table.creatorId, table.status),
    index("approvals_offer_idx").on(table.offerId),
  ],
);

export const approvalEvents = pgTable(
  "approval_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    approvalId: uuid("approval_id")
      .notNull()
      .references(() => approvals.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(),
    payloadHash: text("payload_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "approval_events_type_check",
      sql`${table.eventType} in ('created', 'edited', 'approved', 'rejected', 'expired', 'execution_started', 'execution_succeeded', 'execution_failed')`,
    ),
    index("approval_events_approval_created_idx").on(
      table.approvalId,
      table.createdAt,
    ),
  ],
);
