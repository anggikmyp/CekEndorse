import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { approvals } from "./approvals";
import { offers } from "./offers";
import { creatorProfiles, profiles } from "./users";

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    status: text("status").notNull().default("running"),
    riskLevel: text("risk_level"),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    toolCallCount: integer("tool_call_count").notNull().default(0),
    errorCode: text("error_code"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "agent_runs_status_check",
      sql`${table.status} in ('running', 'succeeded', 'failed')`,
    ),
    check(
      "agent_runs_risk_level_check",
      sql`${table.riskLevel} is null or ${table.riskLevel} in ('low', 'medium', 'high')`,
    ),
    check(
      "agent_runs_tool_call_count_check",
      sql`${table.toolCallCount} >= 0 and ${table.toolCallCount} <= 6`,
    ),
    index("agent_runs_creator_started_idx").on(table.creatorId, table.startedAt),
    index("agent_runs_offer_idx").on(table.offerId),
  ],
);

export const agentToolCalls = pgTable(
  "agent_tool_calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => agentRuns.id, { onDelete: "cascade" }),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creatorProfiles.userId, { onDelete: "cascade" }),
    approvalId: uuid("approval_id").references(() => approvals.id, {
      onDelete: "set null",
    }),
    toolName: text("tool_name").notNull(),
    toolTier: integer("tool_tier").notNull(),
    status: text("status").notNull(),
    riskLevel: text("risk_level"),
    safeInputSummary: text("safe_input_summary"),
    safeResultSummary: text("safe_result_summary"),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("agent_tool_calls_tier_check", sql`${table.toolTier} in (0, 1, 2)`),
    check(
      "agent_tool_calls_status_check",
      sql`${table.status} in ('requested', 'awaiting_approval', 'succeeded', 'failed', 'denied')`,
    ),
    check(
      "agent_tool_calls_risk_level_check",
      sql`${table.riskLevel} is null or ${table.riskLevel} in ('low', 'medium', 'high')`,
    ),
    index("agent_tool_calls_created_status_risk_idx").on(
      table.createdAt,
      table.status,
      table.riskLevel,
    ),
    index("agent_tool_calls_creator_created_idx").on(
      table.creatorId,
      table.createdAt,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    actorRole: text("actor_role").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    outcome: text("outcome").notNull(),
    requestId: text("request_id"),
    metadata: jsonb("metadata").notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "audit_logs_actor_role_check",
      sql`${table.actorRole} in ('creator', 'brand', 'admin', 'system')`,
    ),
    check(
      "audit_logs_outcome_check",
      sql`${table.outcome} in ('success', 'denied', 'failed')`,
    ),
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_actor_created_idx").on(table.actorId, table.createdAt),
  ],
);
