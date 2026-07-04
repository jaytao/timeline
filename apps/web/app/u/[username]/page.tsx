import { createSecretClient } from "@/lib/supabase/secret";
import { fetchPublicEntriesPage, getSignedPhotoUrl } from "@timeline/shared";
import { notFound } from "next/navigation";
import { PublicEntryCard } from "@/components/timeline/PublicEntryCard";

export default async function PublicTimelinePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = createSecretClient();

  const { entries } = await fetchPublicEntriesPage(supabase, username);
  if (entries.length === 0) notFound();

  const entriesWithSignedPhotos = await Promise.all(
    entries.map(async (entry) => ({
      ...entry,
      photos: await Promise.all(
        entry.photos.map(async (photo) => ({
          ...photo,
          url: await getSignedPhotoUrl(supabase, photo.storage_path),
        })),
      ),
    })),
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">@{username}</h1>

      <div className="relative">
        <div className="absolute inset-y-0 w-px bg-neutral-200" style={{ left: 10 }} />

        {entriesWithSignedPhotos.map((entry) => (
          <PublicEntryCard key={entry.id} entry={entry} permalinkHref={`/u/${username}/${entry.id}`} />
        ))}
      </div>
    </main>
  );
}
