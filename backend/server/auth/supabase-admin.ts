import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parsePublicEnv, requireServerEnvVar } from "@/lib/env";

let adminClient: SupabaseClient | undefined;

/**
 * Strictly server-only Supabase service-role client.
 *
 * SECURITY WARNING:
 * - Service-role credentials bypass PostgreSQL RLS.
 * - Never import this module from Client Components or shared client code.
 * - Use only in narrowly scoped server-side administrative or system paths,
 *   and always select explicit metadata columns rather than `SELECT *`.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (adminClient) {
    return adminClient;
  }

  const { NEXT_PUBLIC_SUPABASE_URL } = parsePublicEnv();
  if (!NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL.");
  }

  const serviceRoleKey = requireServerEnvVar("SUPABASE_SERVICE_ROLE_KEY");

  adminClient = createClient(NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return adminClient;
}
