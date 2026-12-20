import { beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { DEMO_ACCOUNTS } from "@/server/db/seed";

/**
 * Real PostgreSQL RLS Integration Test Suite (Architecture Section 20.1 & Workflow B1.4).
 *
 * Runs against a real Supabase/PostgreSQL test database when TEST_DATABASE_URL is set.
 * Expects migrations (0000..0003) and `npm run db:seed` to have been applied to the DB.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("PostgreSQL RLS live integration tests", () => {
  const demoIds = {
    creatorA: "",
    creatorB: "",
    brandA: "",
    brandB: "",
    adminDemo: "",
  };

  beforeAll(async () => {
    const sql = postgres(testDatabaseUrl!, { max: 1, prepare: false });
    try {
      const rows = await sql`
        SELECT id, display_name FROM public.profiles WHERE is_demo = true
      `;
      const byName = new Map(
        rows.map((r) => [String(r.display_name), String(r.id)]),
      );

      demoIds.creatorA = byName.get(DEMO_ACCOUNTS.creatorA.displayName) ?? "";
      demoIds.creatorB = byName.get(DEMO_ACCOUNTS.creatorB.displayName) ?? "";
      demoIds.brandA = byName.get(DEMO_ACCOUNTS.brandA.displayName) ?? "";
      demoIds.brandB = byName.get(DEMO_ACCOUNTS.brandB.displayName) ?? "";
      demoIds.adminDemo = byName.get(DEMO_ACCOUNTS.adminDemo.displayName) ?? "";

      if (
        !demoIds.creatorA ||
        !demoIds.creatorB ||
        !demoIds.brandA ||
        !demoIds.brandB ||
        !demoIds.adminDemo
      ) {
        throw new Error(
          "Seeded demo profiles not found. Run `npm run db:seed` before integration tests.",
        );
      }
    } finally {
      await sql.end();
    }
  });

  async function queryAsUser(
    role: "authenticated" | "anon",
    userId: string | null,
    fn: (tx: postgres.TransactionSql) => Promise<postgres.RowList<postgres.Row[]>>,
  ): Promise<postgres.Row[]> {
    const sql = postgres(testDatabaseUrl!, { max: 1, prepare: false });
    try {
      const result = await sql.begin(async (tx) => {
        if (role === "anon") {
          await tx`SET LOCAL ROLE anon`;
        } else {
          await tx`SET LOCAL ROLE authenticated`;
          await tx`SELECT set_config('request.jwt.claim.sub', ${userId ?? ""}, true)`;
        }
        return fn(tx);
      });
      return [...result];
    } finally {
      await sql.end();
    }
  }

  it("Creator A reads only Creator A offers and is blocked from Creator B offers", async () => {
    const rows = await queryAsUser("authenticated", demoIds.creatorA, (tx) =>
      tx`SELECT id, creator_id FROM public.offers`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.creator_id === demoIds.creatorA)).toBe(true);
    expect(rows.some((r) => r.creator_id === demoIds.creatorB)).toBe(false);
  });

  it("Brand A reads only Brand A offers and brand_visible messages (no internal drafts, no rate cards, no agent logs)", async () => {
    const offers = await queryAsUser("authenticated", demoIds.brandA, (tx) =>
      tx`SELECT id, brand_id FROM public.offers`,
    );
    expect(offers.length).toBeGreaterThan(0);
    expect(offers.every((r) => r.brand_id === demoIds.brandA)).toBe(true);
    expect(offers.some((r) => r.brand_id === demoIds.brandB)).toBe(false);

    const messages = await queryAsUser("authenticated", demoIds.brandA, (tx) =>
      tx`SELECT id, visibility FROM public.messages`,
    );
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((m) => m.visibility === "brand_visible")).toBe(true);

    const rateCards = await queryAsUser("authenticated", demoIds.brandA, (tx) =>
      tx`SELECT id FROM public.rate_cards`,
    );
    expect(rateCards).toHaveLength(0);

    const agentLogs = await queryAsUser("authenticated", demoIds.brandA, (tx) =>
      tx`SELECT id FROM public.agent_tool_calls`,
    );
    expect(agentLogs).toHaveLength(0);
  });

  it("Admin cannot read private offer content, rate cards, or messages directly via RLS", async () => {
    const offers = await queryAsUser("authenticated", demoIds.adminDemo, (tx) =>
      tx`SELECT id FROM public.offers`,
    );
    const messages = await queryAsUser("authenticated", demoIds.adminDemo, (tx) =>
      tx`SELECT id FROM public.messages`,
    );
    const rateCards = await queryAsUser("authenticated", demoIds.adminDemo, (tx) =>
      tx`SELECT id FROM public.rate_cards`,
    );
    expect(offers).toHaveLength(0);
    expect(messages).toHaveLength(0);
    expect(rateCards).toHaveLength(0);
  });

  it("Anonymous cannot read private tables", async () => {
    const offers = await queryAsUser("anon", null, (tx) =>
      tx`SELECT id FROM public.offers`,
    );
    const profiles = await queryAsUser("anon", null, (tx) =>
      tx`SELECT id FROM public.profiles`,
    );
    expect(offers).toHaveLength(0);
    expect(profiles).toHaveLength(0);
  });

  it("Creator cannot escalate own role to admin and Brand cannot self-verify", async () => {
    await expect(
      queryAsUser("authenticated", demoIds.creatorA, (tx) =>
        tx`UPDATE public.profiles SET role = 'admin' WHERE id = ${demoIds.creatorA}`,
      ),
    ).rejects.toThrow();

    await expect(
      queryAsUser("authenticated", demoIds.brandA, (tx) =>
        tx`UPDATE public.brand_profiles SET verification_status = 'verified' WHERE user_id = ${demoIds.brandA}`,
      ),
    ).rejects.toThrow();
  });
});
