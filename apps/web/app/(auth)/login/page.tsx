"use client";

import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  async function handlePasswordSignIn(event: React.FormEvent) {
    event.preventDefault();
    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage({ kind: "error", text: error.message });
      return;
    }

    router.push("/timeline");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form onSubmit={handlePasswordSignIn} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">Sign in</h1>

        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded border px-3 py-2"
        />

        <input
          type="password"
          required
          placeholder="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded border px-3 py-2"
        />

        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Sign in
        </button>

        {message && (
          <p className={`text-sm ${message.kind === "error" ? "text-red-600" : "text-green-600"}`}>
            {message.text}
          </p>
        )}

        <p className="text-sm text-neutral-500">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="underline">
            Sign up
          </Link>
        </p>
      </form>
    </main>
  );
}
