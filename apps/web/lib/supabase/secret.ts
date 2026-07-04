import { createSupabaseClient } from "@timeline/shared";
import { supabaseUrl } from "./env";

/**
 * Secret-key client for server-only use (e.g. minting signed URLs for
 * public timeline pages). Bypasses RLS - never expose to the client, never
 * import from a Client Component.
 */
export function createSecretClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Missing required env var: SUPABASE_SECRET_KEY");

  return createSupabaseClient(supabaseUrl(), key, {
    auth: { persistSession: false },
  });
}
