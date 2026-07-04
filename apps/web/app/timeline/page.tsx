import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { TimelineFeed } from "@/components/timeline/TimelineFeed";
import { SignOutButton } from "@/components/timeline/SignOutButton";

export default async function TimelinePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your timeline</h1>
        <div className="flex items-center gap-4">
          <Link href="/profile" className="rounded border px-3 py-2 text-sm font-medium hover:bg-neutral-50">
            Profile
          </Link>
          <Link href="/entry/new" className="rounded bg-black px-3 py-2 text-sm text-white">
            New entry
          </Link>
          <SignOutButton />
        </div>
      </header>

      <TimelineFeed userId={user.id} />
    </main>
  );
}
