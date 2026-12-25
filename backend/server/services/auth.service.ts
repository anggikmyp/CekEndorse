import "server-only";
import { AppError } from "@/lib/api/response";
import { parseServerEnv } from "@/lib/env";
import {
  registerBrandSchema,
  registerCreatorSchema,
  registerRequestSchema,
  type RegisterBrandInput,
  type RegisterCreatorInput,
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

async function provisionCreator(
  input: RegisterCreatorInput,
  deps: RegisterAccountDependencies,
): Promise<{ profile: UserProfileRecord }> {
  assertPublicRegistrationRole("creator");

  const authUser = await deps.createAuthUser({
    email: input.email,
    password: input.password,
  });

  try {
    const profile = await deps.createCreatorProfile({
      userId: authUser.id,
      displayName: input.displayName,
      primaryPlatform: input.primaryPlatform,
    });
    return { profile };
  } catch (error) {
    await deps.deleteAuthUser(authUser.id).catch(() => undefined);
    throw error;
  }
}

async function provisionBrand(
  input: RegisterBrandInput,
  deps: RegisterAccountDependencies,
): Promise<{ profile: UserProfileRecord }> {
  assertPublicRegistrationRole("brand");

  const authUser = await deps.createAuthUser({
    email: input.email,
    password: input.password,
  });

  try {
    const profile = await deps.createBrandProfile({
      userId: authUser.id,
      displayName: input.brandName,
      brandName: input.brandName,
      businessCategory: input.businessCategory,
      contactEmail: input.email,
    });
    return { profile };
  } catch (error) {
    await deps.deleteAuthUser(authUser.id).catch(() => undefined);
    throw error;
  }
}

/**
 * Registers a Creator account (FR-01). Role is fixed server-side to `creator`.
 */
export async function registerCreatorAccount(
  rawInput: unknown,
  deps: RegisterAccountDependencies = getDefaultDependencies(),
): Promise<{ profile: UserProfileRecord }> {
  const parsed = registerCreatorSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data pendaftaran kreator tidak valid.",
      status: 400,
      details: {
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
    });
  }

  return provisionCreator(parsed.data, deps);
}

/**
 * Registers a Brand account (FR-17). Role is fixed server-side to `brand`
 * with `verificationStatus = "unverified"`, using `brandName` without a
 * separate `displayName` field.
 */
export async function registerBrandAccount(
  rawInput: unknown,
  deps: RegisterAccountDependencies = getDefaultDependencies(),
): Promise<{ profile: UserProfileRecord }> {
  const parsed = registerBrandSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Data pendaftaran brand tidak valid.",
      status: 400,
      details: {
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
    });
  }

  return provisionBrand(parsed.data, deps);
}

/**
 * Registers a public Creator or Brand account via the combined endpoint (FR-01, FR-17, FR-23).
 *
 * SECURITY:
 * - Role is strictly constrained server-side to `creator` or `brand`.
 * - Public registration can NEVER provision an `admin` account.
 * - Brand accounts always start with `verificationStatus = "unverified"` and do not accept `displayName`.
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
  if (input.accountType === "creator") {
    return provisionCreator(
      {
        email: input.email,
        password: input.password,
        displayName: input.displayName,
        primaryPlatform: input.primaryPlatform,
      },
      deps,
    );
  }

  return provisionBrand(
    {
      email: input.email,
      password: input.password,
      brandName: input.brandName,
      businessCategory: input.businessCategory,
    },
    deps,
  );
}
