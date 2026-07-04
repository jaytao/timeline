import { createClient } from "@/lib/supabase/server";
import { fetchOwnProfile } from "@timeline/shared";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ProfileForm } from "@/components/profile/ProfileForm";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await fetchOwnProfile(supabase, user.id);
  if (!profile) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href="/timeline" className="flex w-fit items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
        ← Back to timeline
      </Link>
      <h1 className="text-xl font-semibold">Your profile</h1>
      <ProfileForm profile={profile} />
    </main>
  );
}
