import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FORBIDDEN_ADMIN_PRIVATE_FIELDS } from "@/server/repositories/admin-metadata.repository";

const ALL_17_TABLES = [
  "profiles",
  "creator_profiles",
  "brand_profiles",
  "offer_links",
  "offers",
  "offer_analyses",
  "rate_cards",
  "deals",
  "messages",
  "approvals",
  "approval_events",
  "agent_runs",
  "agent_tool_calls",
  "audit_logs",
  "events",
  "notifications",
  "scheduled_jobs",
] as const;

describe("Drizzle SQL migrations & PostgreSQL RLS policy coverage", () => {
  const schemaSql = readFileSync(
    path.resolve(
      process.cwd(),
      "server/db/migrations/0000_initial_core_schema.sql",
    ),
    "utf8",
  );
  const rlsSql = readFileSync(
    path.resolve(
      process.cwd(),
      "server/db/migrations/0001_rls_policies_and_views.sql",
    ),
    "utf8",
  );

  it("creates all 17 core tables in initial Drizzle migration", () => {
    for (const table of ALL_17_TABLES) {
      expect(schemaSql).toContain(`CREATE TABLE "${table}"`);
    }
  });

  it("enables and forces Row Level Security on all 17 tables", () => {
    for (const table of ALL_17_TABLES) {
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`,
      );
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} FORCE ROW LEVEL SECURITY;`,
      );
    }
  });

  it("restricts brand message visibility strictly to brand_visible", () => {
    expect(rlsSql).toContain("CREATE POLICY messages_brand_select_approved_only");
    expect(rlsSql).toContain("visibility = 'brand_visible'");
  });

  it("includes privilege-escalation and append-only triggers", () => {
    expect(rlsSql).toContain("prevent_profile_privilege_escalation");
    expect(rlsSql).toContain("prevent_brand_self_verification");
    expect(rlsSql).toContain("prevent_append_only_mutation");
  });

  it("defines security_invoker admin metadata views without private content columns", () => {
    const viewSectionIndex = rlsSql.indexOf("CREATE OR REPLACE VIEW public.admin_account_metadata_view");
    expect(viewSectionIndex).toBeGreaterThan(-1);
    const viewSection = rlsSql.slice(viewSectionIndex);

    expect(viewSection).toContain("security_invoker = true");
    expect(viewSection).toContain("admin_agent_logs_metadata_view");
    expect(viewSection).not.toMatch(/SELECT\s+\*/i);

    for (const forbiddenColumn of FORBIDDEN_ADMIN_PRIVATE_FIELDS) {
      expect(viewSection).not.toContain(forbiddenColumn);
    }
  });
});
