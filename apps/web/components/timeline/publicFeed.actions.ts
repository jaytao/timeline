"use server";

import { createSecretClient } from "@/lib/supabase/secret";
import { fetchPublicEntriesPage, getSignedPhotoUrl } from "@timeline/shared";
import type { FeedPage } from "./feed";

/**
 * Server action backing the public timeline's infinite scroll. Public viewers
 * can't sign storage objects themselves (RLS only lets an owner sign their own
 * folder), so we mint short-TTL thumbnail URLs with the service-role key here.
 */
export async function fetchPublicFeedPage(
  username: string,
  cursor: string | null,
): Promise<FeedPage> {
  const supabase = createSecretClient();
  const { entries, nextCursor } = await fetchPublicEntriesPage(supabase, username, cursor);

  const signed = await Promise.all(
    entries.map(async (entry) => ({
      ...entry,
      thumbnailUrl: entry.photos[0]
        ? await getSignedPhotoUrl(supabase, entry.photos[0].storage_path)
        : null,
    })),
  );

  return { entries: signed, nextCursor };
}
