import "server-only";
import { eq, sql } from "drizzle-orm";
import { AppError } from "@/lib/api/response";
import { deleteAccountRequestSchema } from "@/lib/validations/account";
import { getSupabaseAdminClient } from "@/server/auth/supabase-admin";
import type { AuthenticatedActor } from "@/server/policies/rbac";
import { assertRole } from "@/server/policies/rbac";
import { getDb } from "@/server/db/client";
import {
  deals,
  offers,
  profiles,
} from "@/server/db/schema";

export interface DeleteAccountDependencies {
  deleteAuthUser: (userId: string) => Promise<void>;
}

function getDefaultDependencies(): DeleteAccountDependencies {
  return {
    async deleteAuthUser(userId) {
      const admin = getSupabaseAdminClient();
      const { error } = await admin.auth.admin.deleteUser(userId);

      if (error) {
        throw new Error("Supabase Auth account deletion failed.");
      }
    },
  };
}

export async function deleteAccountService(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown,
  deps: DeleteAccountDependencies = getDefaultDependencies(),
): Promise<{ deleted: true }> {
  assertRole(actor, ["creator", "brand"]);

  const parsed = deleteAccountRequestSchema.safeParse(rawInput);

  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Konfirmasi penghapusan akun tidak valid.",
      status: 400,
    });
  }

  if (actor.isDemo) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Akun demo tidak dapat dihapus.",
      status: 403,
    });
  }

  const db = getDb();

  await db.transaction(async (tx) => {
    const [profile] = await tx
      .select({
        id: profiles.id,
        role: profiles.role,
        status: profiles.status,
        isDemo: profiles.isDemo,
      })
      .from(profiles)
      .where(eq(profiles.id, actor.id))
      .for("update");

    if (!profile || profile.role !== actor.role) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Profil akun tidak ditemukan.",
        status: 404,
      });
    }

    if (profile.isDemo) {
      throw new AppError({
        code: "FORBIDDEN",
        message: "Akun demo tidak dapat dihapus.",
        status: 403,
      });
    }

    const offerOwnerColumn =
      actor.role === "creator" ? offers.creatorId : offers.brandId;

    const dealOwnerColumn =
      actor.role === "creator" ? deals.creatorId : deals.brandId;

    const [offerCount] = await tx
      .select({
        total: sql<number>`count(*)::int`,
      })
      .from(offers)
      .where(eq(offerOwnerColumn, actor.id));

    const [dealCount] = await tx
      .select({
        total: sql<number>`count(*)::int`,
      })
      .from(deals)
      .where(eq(dealOwnerColumn, actor.id));

    if ((offerCount?.total ?? 0) > 0 || (dealCount?.total ?? 0) > 0) {
      throw new AppError({
        code: "CONFLICT",
        message:
          "Akun tidak dapat dihapus karena masih memiliki riwayat tawaran atau kerja sama.",
        status: 409,
      });
    }

    await tx
      .update(profiles)
      .set({
        status: "disabled",
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, actor.id));
  });

  try {
    await deps.deleteAuthUser(actor.id);
  } catch {
    await db
      .update(profiles)
      .set({
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, actor.id))
      .catch(() => undefined);

    throw new AppError({
      code: "SERVICE_UNAVAILABLE",
      message: "Penghapusan akun autentikasi gagal. Silakan coba kembali.",
      status: 503,
    });
  }

  try {
    await db.delete(profiles).where(eq(profiles.id, actor.id));
  } catch {
    throw new AppError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Akun autentikasi telah dihapus, tetapi pembersihan data profil belum selesai. Hubungi administrator.",
      status: 503,
    });
  }

  return { deleted: true };
}
