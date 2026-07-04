import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@timeline/shared";
import { supabasePublishableKey, supabaseUrl } from "./env";

export function createClient() {
  return createBrowserClient<Database>(supabaseUrl(), supabasePublishableKey());
}
