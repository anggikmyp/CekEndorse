import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Development & Demo Seed Script (100% synthetic data, ZERO real personal data).
 * Satisfies FR-01 ("Akun demo berfungsi tanpa verifikasi tambahan") and
 * Supabase Auth FK (`profiles.id -> auth.users.id`).
 *
 * Run with: npm run db:seed
 */
export const DEMO_ACCOUNTS = {
  creatorA: {
    email: "demo.creator.a@cekendorse.test",
    password: "DemoPassword123!",
    displayName: "Sinta Demo (Kreator)",
    role: "creator" as const,
  },
  creatorB: {
    email: "demo.creator.b@cekendorse.test",
    password: "DemoPassword123!",
    displayName: "Budi Sintetis (Kreator)",
    role: "creator" as const,
  },
  brandA: {
    email: "demo.brand.a@cekendorse.test",
    password: "DemoPassword123!",
    displayName: "Rani Skincare Demo (Brand)",
    role: "brand" as const,
  },
  brandB: {
    email: "demo.brand.b@cekendorse.test",
    password: "DemoPassword123!",
    displayName: "Kopi Nusantara Sintetis (Brand)",
    role: "brand" as const,
  },
  adminDemo: {
    email: "demo.admin@cekendorse.test",
    password: "DemoPassword123!",
    displayName: "Operator Demo",
    role: "admin" as const,
  },
} as const;

export const DEMO_RECORD_IDS = {
  offerLinkA: "66666666-6666-4666-8666-666666666661",
  offerA1: "77777777-7777-4777-8777-777777777771",
  offerB1: "77777777-7777-4777-8777-777777777772",
  agentRunA1: "88888888-8888-4888-8888-888888888881",
} as const;

function loadEnvLocalIfPresent() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key] && value.length > 0) {
      process.env[key] = value;
    }
  }
}

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

async function ensureDemoAuthUser(
  supabaseUrl: string,
  serviceRoleKey: string,
  account: { email: string; password: string },
): Promise<string> {
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) {
    throw new Error(`Failed to list Supabase Auth users: ${listError.message}`);
  }

  const existing = listData.users.find(
    (user) => user.email?.toLowerCase() === account.email.toLowerCase(),
  );
  if (existing) {
    return existing.id;
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
    });

  if (createError || !created.user) {
    throw new Error(
      `Failed to create demo auth user ${account.email}: ${createError?.message}`,
    );
  }

  return created.user.id;
}

async function seed() {
  loadEnvLocalIfPresent();

  const databaseUrl = process.env.DATABASE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!databaseUrl || !supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY are required to run seed.",
    );
  }

  const creatorAId = await ensureDemoAuthUser(
    supabaseUrl,
    serviceRoleKey,
    DEMO_ACCOUNTS.creatorA,
  );
  const creatorBId = await ensureDemoAuthUser(
    supabaseUrl,
    serviceRoleKey,
    DEMO_ACCOUNTS.creatorB,
  );
  const brandAId = await ensureDemoAuthUser(
    supabaseUrl,
    serviceRoleKey,
    DEMO_ACCOUNTS.brandA,
  );
  const brandBId = await ensureDemoAuthUser(
    supabaseUrl,
    serviceRoleKey,
    DEMO_ACCOUNTS.brandB,
  );
  const adminDemoId = await ensureDemoAuthUser(
    supabaseUrl,
    serviceRoleKey,
    DEMO_ACCOUNTS.adminDemo,
  );

  const sqlClient = postgres(databaseUrl, { max: 1, prepare: false });
  const db = drizzle(sqlClient, { schema });

  try {
    await db
      .insert(schema.profiles)
      .values([
        {
          id: creatorAId,
          displayName: DEMO_ACCOUNTS.creatorA.displayName,
          role: "creator",
          status: "active",
          isDemo: true,
        },
        {
          id: creatorBId,
          displayName: DEMO_ACCOUNTS.creatorB.displayName,
          role: "creator",
          status: "active",
          isDemo: true,
        },
        {
          id: brandAId,
          displayName: DEMO_ACCOUNTS.brandA.displayName,
          role: "brand",
          status: "active",
          isDemo: true,
        },
        {
          id: brandBId,
          displayName: DEMO_ACCOUNTS.brandB.displayName,
          role: "brand",
          status: "active",
          isDemo: true,
        },
        {
          id: adminDemoId,
          displayName: DEMO_ACCOUNTS.adminDemo.displayName,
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
          userId: creatorAId,
          bio: "Kreator kecantikan & gaya hidup (data demo sintetis).",
          primaryPlatform: "TikTok",
          maxRevisionsDefault: 2,
          usageRightsPolicy: "Organik maksimal 30 hari, tanpa iklan berbayar.",
        },
        {
          userId: creatorBId,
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
          userId: brandAId,
          brandName: "Kilau Lokal Skincare (Demo)",
          contactEmail: DEMO_ACCOUNTS.brandA.email,
          verificationStatus: "unverified",
        },
        {
          userId: brandBId,
          brandName: "Kopi Seduh Sintetis (Demo)",
          contactEmail: DEMO_ACCOUNTS.brandB.email,
          verificationStatus: "unverified",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.rateCards)
      .values([
        {
          creatorId: creatorAId,
          contentType: "reels",
          baseRate: 450000,
          minimumPrice: 350000,
          currency: "IDR",
        },
        {
          creatorId: creatorAId,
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
          id: DEMO_RECORD_IDS.offerLinkA,
          creatorId: creatorAId,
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
          id: DEMO_RECORD_IDS.offerA1,
          creatorId: creatorAId,
          brandId: brandAId,
          offerLinkId: DEMO_RECORD_IDS.offerLinkA,
          source: "form",
          sourcePlatform: "formulir",
          rawText:
            "Halo Sinta, kami dari Kilau Lokal Skincare ingin menawarkan 1 Reels dan 2 Story dengan budget Rp500.000 termasuk hak pakai iklan tanpa batas.",
          brandName: "Kilau Lokal Skincare (Demo)",
          budgetAmount: 500000,
          budgetCurrency: "IDR",
          status: "under_review",
          riskLevel: "medium",
          idempotencyKey: "demo-seed-offer-a1",
        },
        {
          id: DEMO_RECORD_IDS.offerB1,
          creatorId: creatorBId,
          brandId: brandBId,
          source: "form",
          sourcePlatform: "formulir",
          rawText:
            "Halo Budi, kami ingin menawarkan 1 Video ulasan kopi dengan budget Rp400.000.",
          brandName: "Kopi Seduh Sintetis (Demo)",
          budgetAmount: 400000,
          budgetCurrency: "IDR",
          status: "submitted",
          riskLevel: "low",
          idempotencyKey: "demo-seed-offer-b1",
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.messages)
      .values([
        {
          id: "99999999-9999-4999-8999-999999999991",
          offerId: DEMO_RECORD_IDS.offerA1,
          senderId: creatorAId,
          senderRole: "creator",
          body: "DRAF INTERNAL: Usulkan kenaikan harga ke Rp850.000 dan batasi hak pakai iklan.",
          visibility: "internal_draft",
        },
        {
          id: "99999999-9999-4999-8999-999999999992",
          offerId: DEMO_RECORD_IDS.offerA1,
          senderId: creatorAId,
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
          id: DEMO_RECORD_IDS.agentRunA1,
          offerId: DEMO_RECORD_IDS.offerA1,
          creatorId: creatorAId,
          status: "succeeded",
          riskLevel: "medium",
          provider: "openrouter",
          model: "google/gemini-2.5-flash",
          promptVersion: "extract-v1.0",
          toolCallCount: 1,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.agentToolCalls)
      .values([
        {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01",
          runId: DEMO_RECORD_IDS.agentRunA1,
          offerId: DEMO_RECORD_IDS.offerA1,
          creatorId: creatorAId,
          toolName: "extract_offer",
          toolTier: 0,
          status: "succeeded",
          riskLevel: "medium",
          safeInputSummary: `offer_id=${DEMO_RECORD_IDS.offerA1}`,
          safeResultSummary: "missing_fields=2",
        },
      ])
      .onConflictDoNothing();

    console.info("Demo seed completed successfully (synthetic Supabase Auth + DB data).");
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
