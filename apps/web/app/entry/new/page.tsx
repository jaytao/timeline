import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { EntryForm } from "@/components/timeline/EntryForm";

export default async function NewEntryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col p-6">
      <EntryForm userId={user.id} />
    </main>
  );
}
