import { createSecretClient } from "@/lib/supabase/secret";
import { fetchPublicEntry, getSignedPhotoUrl } from "@timeline/shared";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PublicEntryCard } from "@/components/timeline/PublicEntryCard";

export default async function PublicEntryPage({
  params,
}: {
  params: Promise<{ username: string; entryId: string }>;
}) {
  const { username, entryId } = await params;
  const supabase = createSecretClient();

  const entry = await fetchPublicEntry(supabase, username, entryId);
  if (!entry) notFound();

  const entryWithSignedPhotos = {
    ...entry,
    photos: await Promise.all(
      entry.photos.map(async (photo) => ({
        ...photo,
        url: await getSignedPhotoUrl(supabase, photo.storage_path),
      })),
    ),
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href={`/u/${username}`} className="flex w-fit items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
        ← @{username}
      </Link>

      <div className="relative">
        <div className="absolute inset-y-0 w-px bg-neutral-200" style={{ left: 10 }} />
        <PublicEntryCard entry={entryWithSignedPhotos} defaultExpanded />
      </div>
    </main>
  );
}
