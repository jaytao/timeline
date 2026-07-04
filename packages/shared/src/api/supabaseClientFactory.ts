import { createClient, type SupabaseClientOptions } from "@supabase/supabase-js";
import type { Database } from "../types/database";

export function createSupabaseClient(
  url: string,
  publishableKey: string,
  options?: SupabaseClientOptions<"public">,
) {
  return createClient<Database>(url, publishableKey, options);
}

export type SupabaseClient = ReturnType<typeof createSupabaseClient>;
