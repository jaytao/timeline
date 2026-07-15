import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/secret";
import { fetchProfileByUsername } from "@timeline/shared";
import { notFound, redirect } from "next/navigation";
import { TimelineFeed } from "@/components/timeline/TimelineFeed";

export default async function PublicTimelinePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const profile = await fetchProfileByUsername(createSecretClient(), username);
  if (!profile || !profile.is_public) notFound();

  // Who is looking? The public profile stays part of the app for a signed-in
  // viewer (their nav persists), so we resolve the viewer's session here.
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();

  // Viewing your own public profile: send you to your own editable timeline.
  if (user?.id === profile.id) redirect("/timeline");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col p-6">
      <TimelineFeed variant="public" username={username} viewerAuthenticated={Boolean(user)} />
    </main>
  );
}
