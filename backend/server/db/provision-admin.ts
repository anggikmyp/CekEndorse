import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Manual, CLI-only Admin Provisioning Script (FR-23, Phase B1.2 & B11.1).
 *
 * SECURITY:
 * - Public HTTP registration MUST NEVER allow self-assigning `admin`.
 * - Admin accounts must be provisioned manually by an operator with direct
 *   database credentials.
 *
 * Usage:
 *   DATABASE_URL=... npm run admin:provision -- --user-id=<auth-user-uuid> --name="Operator"
 */
function parseArgs(argv: string[]) {
  const args = new Map<string, string>();
  for (const item of argv) {
    const match = item.match(/^--([^=]+)=(.+)$/);
    if (match?.[1] && match[2]) {
      args.set(match[1], match[2]);
    }
  }
  return {
    userId: args.get("user-id"),
    displayName: args.get("name") ?? "Admin Operator",
  };
}

async function provisionAdmin() {
  const { userId, displayName } = parseArgs(process.argv.slice(2));
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!userId || !uuidPattern.test(userId)) {
    throw new Error(
      "Invalid or missing --user-id=<uuid> (must match an existing Supabase auth.users.id).",
    );
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required.");
  }

  const sqlClient = postgres(databaseUrl, { max: 1, prepare: false });
  const db = drizzle(sqlClient, { schema });

  try {
    const existing = await db
      .select({ id: schema.profiles.id, role: schema.profiles.role })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, userId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(schema.profiles)
        .set({
          role: "admin",
          status: "active",
          displayName,
          updatedAt: new Date(),
        })
        .where(eq(schema.profiles.id, userId));
    } else {
      await db.insert(schema.profiles).values({
        id: userId,
        displayName,
        role: "admin",
        status: "active",
        isDemo: false,
      });
    }

    await db.insert(schema.auditLogs).values({
      actorId: null,
      actorRole: "system",
      entityType: "profile",
      entityId: userId,
      action: "admin.provisioned",
      outcome: "success",
      metadata: { via: "cli" },
    });

    console.info(`Admin account provisioned for user_id=${userId}`);
  } finally {
    await sqlClient.end();
  }
}

provisionAdmin().catch((error) => {
  console.error("Admin provisioning failed:", error.message);
  process.exit(1);
});
