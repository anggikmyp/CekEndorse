import { createHash } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Development & Demo Seed Script (100% synthetic data, ZERO real personal data).
 * Run with: npm run db:seed
 */
export const DEMO_IDS = {
  creatorA: "11111111-1111-4111-8111-111111111111",
  creatorB: "22222222-2222-4222-8222-222222222222",
  brandA: "33333333-3333-4333-8333-333333333333",
  brandB: "44444444-4444-4444-8444-444444444444",
  adminDemo: "55555555-5555-4555-8555-555555555555",
  offerLinkA: "66666666-6666-4666-8666-666666666661",
  offerA1: "77777777-7777-4777-8777-777777777771",
  offerB1: "77777777-7777-4777-8777-777777777772",
  agentRunA1: "88888888-8888-4888-8888-888888888881",
} as const;

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run seed.");
  }

  const sqlClient = postgres(databaseUrl, { max: 1, prepare: false });
  const db = drizzle(sqlClient, { schema });

  try {
    await db
      .insert(schema.profiles)
      .values([
        {
          id: DEMO_IDS.creatorA,
          displayName: "Sinta Demo (Kreator)",
          role: "creator",
          status: "active",
          isDemo: true,
        },
        {
          id: DEMO_IDS.creatorB,
          displayName: "Budi Sintetis (Kreator)",
          role: "creator",
          status: "active",
          isDemo: true,
        },
        {
          id: DEMO_IDS.brandA,
          displayName: "Rani Skincare Demo (Brand)",
          role: "brand",
          status: "active",
          isDemo: true,
        },
        {
          id: DEMO_IDS.brandB,
          displayName: "Kopi Nusantara Sintetis (Brand)",
          role: "brand",
          status: "active",
          isDemo: true,
        },
        {
          id: DEMO_IDS.adminDemo,
          displayName: "Operator Demo",
          role: "admin",
          status: "active",
          isDemo: true,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.creatorProfiles)
      .values([
        {
          userId: DEMO_IDS.creatorA,
          bio: "Kreator kecantikan & gaya hidup (data demo sintetis).",
          primaryPlatform: "TikTok",
          maxRevisionsDefault: 2,
          usageRightsPolicy: "Organik maksimal 30 hari, tanpa iklan berbayar.",
        },
        {
          userId: DEMO_IDS.creatorB,
          bio: "Kreator kuliner lokal (data demo sintetis).",
          primaryPlatform: "Instagram",
          maxRevisionsDefault: 1,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.brandProfiles)
      .values([
        {
          userId: DEMO_IDS.brandA,
          brandName: "Kilau Lokal Skincare (Demo)",
          contactEmail: "demo-brand-a@example.invalid",
          verificationStatus: "unverified",
        },
        {
          userId: DEMO_IDS.brandB,
          brandName: "Kopi Seduh Sintetis (Demo)",
          contactEmail: "demo-brand-b@example.invalid",
          verificationStatus: "unverified",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.rateCards)
      .values([
        {
          creatorId: DEMO_IDS.creatorA,
          contentType: "reels",
          baseRate: 450000,
          minimumPrice: 350000,
          currency: "IDR",
        },
        {
          creatorId: DEMO_IDS.creatorA,
          contentType: "story",
          baseRate: 150000,
          minimumPrice: 100000,
          currency: "IDR",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.offerLinks)
      .values([
        {
          id: DEMO_IDS.offerLinkA,
          creatorId: DEMO_IDS.creatorA,
          tokenHash: hashToken("demo-sinta-offer-link-token"),
          label: "Tautan Tawaran Demo Sinta",
          isActive: true,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.offers)
      .values([
        {
          id: DEMO_IDS.offerA1,
          creatorId: DEMO_IDS.creatorA,
          brandId: DEMO_IDS.brandA,
          offerLinkId: DEMO_IDS.offerLinkA,
          source: "form",
          sourcePlatform: "formulir",
          rawText:
            "Halo Sinta, kami dari Kilau Lokal Skincare ingin menawarkan 1 Reels dan 2 Story dengan budget Rp500.000 termasuk hak pakai iklan tanpa batas.",
          brandName: "Kilau Lokal Skincare (Demo)",
          budgetAmount: 500000,
          budgetCurrency: "IDR",
          status: "under_review",
          riskLevel: "medium",
        },
        {
          id: DEMO_IDS.offerB1,
          creatorId: DEMO_IDS.creatorB,
          brandId: DEMO_IDS.brandB,
          source: "form",
          sourcePlatform: "formulir",
          rawText:
            "Halo Budi, kami ingin menawarkan 1 Video ulasan kopi dengan budget Rp400.000.",
          brandName: "Kopi Seduh Sintetis (Demo)",
          budgetAmount: 400000,
          budgetCurrency: "IDR",
          status: "submitted",
          riskLevel: "low",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.messages)
      .values([
        {
          offerId: DEMO_IDS.offerA1,
          senderId: DEMO_IDS.creatorA,
          senderRole: "creator",
          body: "DRAF INTERNAL: Usulkan kenaikan harga ke Rp850.000 dan batasi hak pakai iklan.",
          visibility: "internal_draft",
        },
        {
          offerId: DEMO_IDS.offerA1,
          senderId: DEMO_IDS.creatorA,
          senderRole: "creator",
          body: "Halo tim Kilau Lokal Skincare, terima kasih atas tawarannya. Apakah hak pakai iklan dapat dibatasi 30 hari?",
          visibility: "brand_visible",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.agentRuns)
      .values([
        {
          id: DEMO_IDS.agentRunA1,
          offerId: DEMO_IDS.offerA1,
          creatorId: DEMO_IDS.creatorA,
          status: "succeeded",
          riskLevel: "medium",
          provider: "openrouter",
          model: "google/gemini-2.5-flash",
          promptVersion: "v1.0",
          toolCallCount: 2,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.agentToolCalls)
      .values([
        {
          runId: DEMO_IDS.agentRunA1,
          offerId: DEMO_IDS.offerA1,
          creatorId: DEMO_IDS.creatorA,
          toolName: "extract_offer",
          toolTier: 0,
          status: "succeeded",
          riskLevel: "medium",
          safeInputSummary: "offer_id=offerA1",
          safeResultSummary: "extracted_fields=7",
        },
      ])
      .onConflictDoNothing();

    console.info("Demo seed completed successfully (synthetic data only).");
  } finally {
    await sqlClient.end();
  }
}

if (require.main === module) {
  seed().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
