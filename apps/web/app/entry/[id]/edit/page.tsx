import { createClient } from "@/lib/supabase/server";
import { fetchEntryById } from "@timeline/shared";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { EntryForm } from "@/components/timeline/EntryForm";

export default async function EditEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const entry = await fetchEntryById(supabase, id);
  if (!entry || entry.user_id !== user.id) notFound();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link
        href="/timeline"
        className="flex w-fit items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900"
      >
        ← Back to timeline
      </Link>
      <h1 className="text-xl font-semibold">Edit entry</h1>
      <EntryForm userId={user.id} entry={entry} />
    </main>
  );
}
