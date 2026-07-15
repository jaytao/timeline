import { createClient } from "@/lib/supabase/server";
import { fetchOwnProfile } from "@timeline/shared";
import { redirect } from "next/navigation";
import { TimelineFeed } from "@/components/timeline/TimelineFeed";

export default async function TimelinePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await fetchOwnProfile(supabase, user.id);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col p-6">
      <TimelineFeed variant="own" userId={user.id} username={profile?.username} />
    </main>
  );
}
