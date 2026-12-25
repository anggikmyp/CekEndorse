import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    displayName: text("display_name").notNull(),
    role: text("role").notNull(),
    status: text("status").notNull().default("active"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("profiles_role_check", sql`${table.role} in ('creator', 'brand', 'admin')`),
    check("profiles_status_check", sql`${table.status} in ('active', 'disabled')`),
    index("profiles_role_status_idx").on(table.role, table.status),
  ],
);

export const creatorProfiles = pgTable("creator_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  bio: text("bio"),
  primaryPlatform: text("primary_platform"),
  maxRevisionsDefault: integer("max_revisions_default"),
  usageRightsPolicy: text("usage_rights_policy"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const brandProfiles = pgTable(
  "brand_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    brandName: text("brand_name").notNull(),
    businessCategory: text("brand_category"),
    contactEmail: text("contact_email"),
    verificationStatus: text("verification_status")
      .notNull()
      .default("unverified"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "brand_profiles_verification_status_check",
      sql`${table.verificationStatus} in ('unverified', 'pending', 'verified', 'rejected')`,
    ),
  ],
);
