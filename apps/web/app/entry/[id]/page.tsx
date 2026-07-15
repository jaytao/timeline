import { createClient } from "@/lib/supabase/server";
import { fetchEntryById, fetchOwnProfile, getSignedPhotoUrl } from "@timeline/shared";
import { notFound, redirect } from "next/navigation";
import { EventDetail } from "@/components/timeline/EventDetail";
import { EventDetailActions } from "@/components/timeline/EventDetailActions";

export default async function EntryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const entry = await fetchEntryById(supabase, id);
  if (!entry || entry.user_id !== user.id) notFound();

  const [profile, photos] = await Promise.all([
    fetchOwnProfile(supabase, user.id),
    Promise.all(
      entry.photos.map(async (photo) => ({
        ...photo,
        url: await getSignedPhotoUrl(supabase, photo.storage_path),
      })),
    ),
  ]);

  const sharePath =
    entry.is_public && profile?.username ? `/u/${profile.username}/${entry.id}` : undefined;

  return (
    <main className="flex flex-1 flex-col bg-neutral-50">
      <EventDetail
        entry={{ ...entry, photos }}
        backHref="/timeline"
        actions={<EventDetailActions editHref={`/entry/${entry.id}/edit`} sharePath={sharePath} />}
      />
    </main>
  );
}
