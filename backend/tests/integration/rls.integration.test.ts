import { describe, expect, it } from "vitest";
import postgres from "postgres";
import { DEMO_IDS } from "@/server/db/seed";

/**
 * Real PostgreSQL RLS Integration Test Suite (Architecture Section 20.1 & Workflow B1.4).
 *
 * Runs against a real Supabase/PostgreSQL test database when TEST_DATABASE_URL is set.
 * Expects migrations (0000 + 0001) and `npm run db:seed` to have been applied to the test DB.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("PostgreSQL RLS live integration tests", () => {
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
    const rows = await queryAsUser("authenticated", DEMO_IDS.creatorA, (tx) =>
      tx`SELECT id, creator_id FROM public.offers`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.creator_id === DEMO_IDS.creatorA)).toBe(true);
  });

  it("Brand A reads only Brand A offers and brand_visible messages (no internal drafts, no rate cards, no agent logs)", async () => {
    const offers = await queryAsUser("authenticated", DEMO_IDS.brandA, (tx) =>
      tx`SELECT id, brand_id FROM public.offers`,
    );
    expect(offers.length).toBeGreaterThan(0);
    expect(offers.every((r) => r.brand_id === DEMO_IDS.brandA)).toBe(true);

    const messages = await queryAsUser("authenticated", DEMO_IDS.brandA, (tx) =>
      tx`SELECT id, visibility FROM public.messages`,
    );
    expect(messages.every((m) => m.visibility === "brand_visible")).toBe(true);

    const rateCards = await queryAsUser("authenticated", DEMO_IDS.brandA, (tx) =>
      tx`SELECT id FROM public.rate_cards`,
    );
    expect(rateCards).toHaveLength(0);

    const agentLogs = await queryAsUser("authenticated", DEMO_IDS.brandA, (tx) =>
      tx`SELECT id FROM public.agent_tool_calls`,
    );
    expect(agentLogs).toHaveLength(0);
  });

  it("Admin cannot read private offer content or messages directly via RLS", async () => {
    const offers = await queryAsUser("authenticated", DEMO_IDS.adminDemo, (tx) =>
      tx`SELECT id FROM public.offers`,
    );
    const messages = await queryAsUser("authenticated", DEMO_IDS.adminDemo, (tx) =>
      tx`SELECT id FROM public.messages`,
    );
    expect(offers).toHaveLength(0);
    expect(messages).toHaveLength(0);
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

  it("Creator cannot escalate own role to admin via UPDATE", async () => {
    await expect(
      queryAsUser("authenticated", DEMO_IDS.creatorA, (tx) =>
        tx`UPDATE public.profiles SET role = 'admin' WHERE id = ${DEMO_IDS.creatorA}`,
      ),
    ).rejects.toThrow();
  });
});
