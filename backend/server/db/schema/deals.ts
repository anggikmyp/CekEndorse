import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { offers } from "./offers";
import { brandProfiles, creatorProfiles, profiles } from "./users";

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    brandId: uuid("brand_id").references(() => brandProfiles.userId, {
      onDelete: "set null",
    }),
    finalPrice: integer("final_price").notNull(),
    currency: text("currency").notNull().default("IDR"),
    usageRights: text("usage_rights"),
    revisions: integer("revisions").notNull().default(0),
    publishDate: timestamp("publish_date", { withTimezone: true }),
    deadline: timestamp("deadline", { withTimezone: true }),
    status: text("status").notNull().default("accepted"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("deals_offer_id_uidx").on(table.offerId),
    check("deals_final_price_check", sql`${table.finalPrice} >= 0`),
    check("deals_revisions_check", sql`${table.revisions} >= 0`),
    check(
      "deals_status_check",
      sql`${table.status} in ('negotiating', 'accepted', 'deal_active', 'completed', 'rejected', 'cancelled')`,
    ),
    index("deals_creator_status_idx").on(table.creatorId, table.status),
    index("deals_brand_status_idx").on(table.brandId, table.status),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    senderRole: text("sender_role").notNull(),
    body: text("body").notNull(),
    visibility: text("visibility").notNull().default("internal_draft"),
    approvedApprovalId: uuid("approved_approval_id"),
    brandResponseDecision: text("brand_response_decision"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "messages_sender_role_check",
      sql`${table.senderRole} in ('creator', 'brand')`,
    ),
    check(
      "messages_visibility_check",
      sql`${table.visibility} in ('internal_draft', 'brand_visible')`,
    ),
    check(
      "messages_brand_response_decision_check",
      sql`${table.brandResponseDecision} is null or ${table.brandResponseDecision} in ('agree', 'negotiate', 'reject')`,
    ),
    index("messages_offer_created_idx").on(table.offerId, table.createdAt),
    index("messages_offer_visibility_idx").on(table.offerId, table.visibility),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    dealId: uuid("deal_id").references(() => deals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    eventType: text("event_type").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "events_type_check",
      sql`${table.eventType} in ('publish', 'deadline', 'reminder')`,
    ),
    index("events_creator_starts_idx").on(table.creatorId, table.startsAt),
    index("events_deal_idx").on(table.dealId),
  ],
);
