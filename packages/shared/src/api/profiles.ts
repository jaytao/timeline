import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";
import type { Profile } from "../types/profile";

type Client = SupabaseClient<Database>;

export async function fetchOwnProfile(client: Client, userId: string): Promise<Profile | null> {
  const { data, error } = await client.from("profiles").select("*").eq("id", userId).single();
  if (error) return null;
  return data;
}

export async function fetchProfileByUsername(
  client: Client,
  username: string,
): Promise<Profile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("username", username)
    .single();
  if (error) return null;
  return data;
}

export async function updateProfile(
  client: Client,
  userId: string,
  patch: Database["public"]["Tables"]["profiles"]["Update"],
): Promise<Profile> {
  const { data, error } = await client
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}
