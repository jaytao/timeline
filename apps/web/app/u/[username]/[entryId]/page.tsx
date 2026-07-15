import { createSecretClient } from "@/lib/supabase/secret";
import { fetchPublicEntry, getSignedPhotoUrl } from "@timeline/shared";
import { notFound } from "next/navigation";
import { EventDetail } from "@/components/timeline/EventDetail";

export default async function PublicEntryPage({
  params,
}: {
  params: Promise<{ username: string; entryId: string }>;
}) {
  const { username, entryId } = await params;
  const supabase = createSecretClient();

  const entry = await fetchPublicEntry(supabase, username, entryId);
  if (!entry) notFound();

  const photos = await Promise.all(
    entry.photos.map(async (photo) => ({
      ...photo,
      url: await getSignedPhotoUrl(supabase, photo.storage_path),
    })),
  );

  return (
    <main className="flex flex-1 flex-col bg-neutral-50">
      <EventDetail entry={{ ...entry, photos }} backHref={`/u/${username}`} />
    </main>
  );
}
