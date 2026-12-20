import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/response";
import { parsePublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/auth/supabase-server";
import {
  assertActiveAccount,
  assertRole,
  type AuthenticatedActor,
} from "@/server/policies/rbac";
import {
  findProfileById,
  type UserProfileRecord,
} from "@/server/repositories/profile.repository";
import type { UserRole } from "@/types/domain";

export interface AuthenticatedSession {
  actor: AuthenticatedActor;
  profile: UserProfileRecord;
}

export function extractBearerToken(request?: Request): string | null {
  const authHeader = request?.headers.get("authorization");
  if (!authHeader) {
    return null;
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token && token.length > 0 ? token : null;
}

async function resolveSupabaseAuthUser(request?: Request): Promise<{
  id: string;
  email?: string;
} | null> {
  const bearerToken = extractBearerToken(request);

  if (bearerToken) {
    const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
      parsePublicEnv();
    if (!NEXT_PUBLIC_SUPABASE_URL || !NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message: "Konfigurasi Supabase Auth belum lengkap di server.",
        status: 503,
      });
    }

    const tokenClient = createClient(
      NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    const { data, error } = await tokenClient.auth.getUser(bearerToken);
    if (error || !data.user) {
      return null;
    }

    return {
      id: data.user.id,
      email: data.user.email ?? undefined,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? undefined,
  };
}

/**
 * Resolves the authenticated session from Supabase Auth and loads the trusted
 * role & account status from PostgreSQL `profiles`. Never trusts browser claims.
 */
export async function getAuthenticatedSession(
  request?: Request,
): Promise<AuthenticatedSession | null> {
  const authUser = await resolveSupabaseAuthUser(request);
  if (!authUser) {
    return null;
  }

  const profile = await findProfileById(authUser.id);
  if (!profile) {
    return null;
  }

  const actor: AuthenticatedActor = {
    id: profile.id,
    role: profile.role,
    status: profile.status,
    email: authUser.email,
    isDemo: profile.isDemo,
  };

  return { actor, profile };
}

/**
 * Enforces valid Supabase session, active account status, and optional RBAC roles.
 */
export async function requireAuthenticatedSession(
  request?: Request,
  options?: { allowedRoles?: readonly UserRole[] },
): Promise<AuthenticatedSession> {
  const session = await getAuthenticatedSession(request);
  if (!session) {
    throw new AppError({
      code: "UNAUTHORIZED",
      message: "Sesi tidak valid atau belum login.",
      status: 401,
    });
  }

  assertActiveAccount(session.actor);

  if (options?.allowedRoles) {
    assertRole(session.actor, options.allowedRoles);
  }

  return session;
}
