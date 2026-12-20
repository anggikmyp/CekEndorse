import { sql } from "drizzle-orm";
import {
  boolean,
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
import { brandProfiles, creatorProfiles } from "./users";

export const offerLinks = pgTable(
  "offer_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    label: text("label"),
    isActive: boolean("is_active").notNull().default(true),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    disabledAt: timestamp("disabled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("offer_links_token_hash_uidx").on(table.tokenHash),
    index("offer_links_creator_active_idx").on(table.creatorId, table.isActive),
  ],
);

export const offers = pgTable(
  "offers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    brandId: uuid("brand_id").references(() => brandProfiles.userId, {
      onDelete: "set null",
    }),
    offerLinkId: uuid("offer_link_id").references(() => offerLinks.id, {
      onDelete: "set null",
    }),
    source: text("source").notNull(),
    sourcePlatform: text("source_platform"),
    rawText: text("raw_text"),
    brandName: text("brand_name"),
    budgetAmount: integer("budget_amount"),
    budgetCurrency: text("budget_currency").notNull().default("IDR"),
    status: text("status").notNull().default("submitted"),
    riskLevel: text("risk_level"),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("offers_source_check", sql`${table.source} in ('paste', 'form')`),
    check(
      "offers_status_check",
      sql`${table.status} in ('submitted', 'under_review', 'replied', 'negotiating', 'accepted', 'rejected', 'cancelled', 'deal_active', 'completed')`,
    ),
    check(
      "offers_risk_level_check",
      sql`${table.riskLevel} is null or ${table.riskLevel} in ('low', 'medium', 'high')`,
    ),
    check(
      "offers_budget_amount_check",
      sql`${table.budgetAmount} is null or ${table.budgetAmount} >= 0`,
    ),
    index("offers_creator_created_idx").on(table.creatorId, table.createdAt),
    index("offers_brand_created_idx").on(table.brandId, table.createdAt),
    index("offers_status_created_idx").on(table.status, table.createdAt),
    uniqueIndex("offers_brand_idempotency_key_uidx").on(
      table.brandId,
      table.idempotencyKey,
    ),
  ],
);

export const offerAnalyses = pgTable(
  "offer_analyses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    extractedData: jsonb("extracted_data").notNull(),
    riskFlags: jsonb("risk_flags").notNull().default(sql`'[]'::jsonb`),
    recommendedPlan: text("recommended_plan"),
    draftReply: text("draft_reply"),
    modelProvider: text("model_provider").notNull(),
    modelName: text("model_name").notNull(),
    promptVersion: text("prompt_version").notNull(),
    schemaVersion: text("schema_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("offer_analyses_offer_created_idx").on(table.offerId, table.createdAt),
    index("offer_analyses_creator_created_idx").on(
      table.creatorId,
      table.createdAt,
    ),
  ],
);

export const rateCards = pgTable(
  "rate_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    contentType: text("content_type").notNull(),
    baseRate: integer("base_rate").notNull(),
    minimumPrice: integer("minimum_price"),
    currency: text("currency").notNull().default("IDR"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("rate_cards_base_rate_check", sql`${table.baseRate} >= 0`),
    check(
      "rate_cards_minimum_price_check",
      sql`${table.minimumPrice} is null or ${table.minimumPrice} >= 0`,
    ),
    uniqueIndex("rate_cards_creator_content_type_uidx").on(
      table.creatorId,
      table.contentType,
    ),
  ],
);
