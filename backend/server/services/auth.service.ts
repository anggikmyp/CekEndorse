import "server-only";
import { AppError } from "@/lib/api/response";
import { parseServerEnv } from "@/lib/env";
import {
  registerRequestSchema,
  type RegisterRequestInput,
} from "@/lib/validations/auth";
import { getSupabaseAdminClient } from "@/server/auth/supabase-admin";
import { assertPublicRegistrationRole } from "@/server/policies/rbac";
import {
  createBrandAccountProfile,
  createCreatorAccountProfile,
  type UserProfileRecord,
} from "@/server/repositories/profile.repository";

export interface RegisterAccountDependencies {
  createAuthUser: (input: {
    email: string;
    password: string;
  }) => Promise<{ id: string }>;
  deleteAuthUser: (userId: string) => Promise<void>;
  createCreatorProfile: typeof createCreatorAccountProfile;
  createBrandProfile: typeof createBrandAccountProfile;
}

function getDefaultDependencies(): RegisterAccountDependencies {
  return {
    async createAuthUser({ email, password }) {
      const admin = getSupabaseAdminClient();
      const { APP_ENV } = parseServerEnv();
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: APP_ENV === "development",
      });

      if (error || !data.user) {
        const message = error?.message ?? "";
        if (/already|registered|exists/i.test(message)) {
          throw new AppError({
            code: "CONFLICT",
            message: "Email sudah terdaftar.",
            status: 409,
          });
        }
        throw new AppError({
          code: "SERVICE_UNAVAILABLE",
          message: "Gagal membuat akun autentikasi.",
          status: 503,
        });
      }

      return { id: data.user.id };
    },
    async deleteAuthUser(userId) {
      const admin = getSupabaseAdminClient();
      await admin.auth.admin.deleteUser(userId);
    },
    createCreatorProfile: createCreatorAccountProfile,
    createBrandProfile: createBrandAccountProfile,
  };
}

/**
 * Registers a public Creator or Brand account (FR-01, FR-17, FR-23).
 *
 * SECURITY:
 * - Role is strictly constrained server-side to `creator` or `brand`.
 * - Public registration can NEVER provision an `admin` account.
 * - Brand accounts always start with `verificationStatus = "unverified"`.
 */
export async function registerPublicAccount(
  rawInput: unknown,
  deps: RegisterAccountDependencies = getDefaultDependencies(),
): Promise<{ profile: UserProfileRecord }> {
  const parsed = registerRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data pendaftaran tidak valid.",
      status: 400,
      details: {
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
    });
  }

  const input: RegisterRequestInput = parsed.data;
  assertPublicRegistrationRole(input.accountType);

  const authUser = await deps.createAuthUser({
    email: input.email,
    password: input.password,
  });

  try {
    if (input.accountType === "creator") {
      const profile = await deps.createCreatorProfile({
        userId: authUser.id,
        displayName: input.displayName,
        primaryPlatform: input.primaryPlatform,
      });
      return { profile };
    }

    const profile = await deps.createBrandProfile({
      userId: authUser.id,
      displayName: input.displayName,
      brandName: input.brandName!,
      contactEmail: input.email,
    });
    return { profile };
  } catch (error) {
    await deps.deleteAuthUser(authUser.id).catch(() => undefined);
    throw error;
  }
}
