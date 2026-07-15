import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";
import type { Entry } from "../types/entry";
import type { EntryFormValues } from "../schemas/entry.schema";

type Client = SupabaseClient<Database>;

const ENTRY_SELECT = "*, photos(*)" as const;

const PAGE_SIZE = 20;

export interface EntriesPage {
  entries: Entry[];
  nextCursor: string | null;
}

/**
 * Cursor-paginates the signed-in user's OWN feed by (start_date, id)
 * descending. `cursor` is the `start_date,id` pair of the last row from the
 * previous page. Filters explicitly by `userId` so that other users' public
 * entries (which RLS also grants SELECT on) never leak into your timeline -
 * public only means an entry is reachable via your shareable profile/permalink.
 */
export async function fetchEntriesPage(
  client: Client,
  userId: string,
  cursor?: string | null,
): Promise<EntriesPage> {
  let query = client
    .from("entries")
    .select(ENTRY_SELECT)
    .eq("user_id", userId)
    .order("start_date", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE);

  if (cursor) {
    const [cursorDate, cursorId] = cursor.split(",");
    query = query.or(
      `start_date.lt.${cursorDate},and(start_date.eq.${cursorDate},id.lt.${cursorId})`,
    );
  }

  const { data, error } = await query;
  if (error) throw error;

  const entries = (data ?? []) as Entry[];
  const last = entries.at(-1);
  const nextCursor = entries.length === PAGE_SIZE && last ? `${last.start_date},${last.id}` : null;

  return { entries, nextCursor };
}

export async function fetchPublicEntriesPage(
  client: Client,
  username: string,
  cursor?: string | null,
): Promise<EntriesPage> {
  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("id")
    .eq("username", username)
    .eq("is_public", true)
    .single();

  if (profileError || !profile) return { entries: [], nextCursor: null };

  let query = client
    .from("entries")
    .select(ENTRY_SELECT)
    .eq("user_id", profile.id)
    .eq("is_public", true)
    .order("start_date", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE);

  if (cursor) {
    const [cursorDate, cursorId] = cursor.split(",");
    query = query.or(
      `start_date.lt.${cursorDate},and(start_date.eq.${cursorDate},id.lt.${cursorId})`,
    );
  }

  const { data, error } = await query;
  if (error) throw error;

  const entries = (data ?? []) as Entry[];
  const last = entries.at(-1);
  const nextCursor = entries.length === PAGE_SIZE && last ? `${last.start_date},${last.id}` : null;

  return { entries, nextCursor };
}

export async function fetchEntryById(client: Client, entryId: string): Promise<Entry | null> {
  const { data, error } = await client.from("entries").select(ENTRY_SELECT).eq("id", entryId).single();
  if (error) return null;
  return data as Entry;
}

/**
 * Fetches a single entry for its permalink page. Only ever returns a result
 * when both the owning profile and the entry itself are public - callers
 * should treat `null` as a 404, with no owner-bypass.
 */
export async function fetchPublicEntry(
  client: Client,
  username: string,
  entryId: string,
): Promise<Entry | null> {
  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("id")
    .eq("username", username)
    .eq("is_public", true)
    .single();

  if (profileError || !profile) return null;

  const { data, error } = await client
    .from("entries")
    .select(ENTRY_SELECT)
    .eq("id", entryId)
    .eq("user_id", profile.id)
    .eq("is_public", true)
    .single();

  if (error) return null;
  return data as Entry;
}

export async function createEntry(
  client: Client,
  userId: string,
  values: EntryFormValues,
): Promise<Entry> {
  const { data, error } = await client
    .from("entries")
    .insert({
      user_id: userId,
      title: values.title ?? null,
      body: values.body ?? null,
      start_date: values.startDate,
      end_date: values.endDate,
      location: values.location ?? null,
      category: values.category ?? null,
      tags: values.tags ?? [],
      is_public: values.isPublic,
      is_important: values.isImportant,
    })
    .select(ENTRY_SELECT)
    .single();

  if (error) throw error;
  return data as Entry;
}

export async function updateEntry(
  client: Client,
  entryId: string,
  values: Partial<EntryFormValues>,
): Promise<Entry> {
  const patch: Database["public"]["Tables"]["entries"]["Update"] = {
    ...(values.title !== undefined && { title: values.title ?? null }),
    ...(values.body !== undefined && { body: values.body ?? null }),
    ...(values.startDate !== undefined && { start_date: values.startDate }),
    ...(values.endDate !== undefined && { end_date: values.endDate }),
    ...(values.location !== undefined && { location: values.location ?? null }),
    ...(values.category !== undefined && { category: values.category ?? null }),
    ...(values.tags !== undefined && { tags: values.tags ?? [] }),
    ...(values.isPublic !== undefined && { is_public: values.isPublic }),
    ...(values.isImportant !== undefined && { is_important: values.isImportant }),
  };

  const { data, error } = await client
    .from("entries")
    .update(patch)
    .eq("id", entryId)
    .select(ENTRY_SELECT)
    .single();

  if (error) throw error;
  return data as Entry;
}

export async function deleteEntry(client: Client, entryId: string): Promise<void> {
  const { error } = await client.from("entries").delete().eq("id", entryId);
  if (error) throw error;
}
