"use client";

import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useState } from "react";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  async function handleSignUp(event: React.FormEvent) {
    event.preventDefault();
    const supabase = createClient();

    const { error } = await supabase.auth.signUp({ email, password });
    setMessage(
      error
        ? { kind: "error", text: error.message }
        : { kind: "info", text: "Account created - check your email to confirm, then sign in." },
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form onSubmit={handleSignUp} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">Create an account</h1>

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
          minLength={6}
          placeholder="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded border px-3 py-2"
        />

        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Create account
        </button>

        {message && (
          <p className={`text-sm ${message.kind === "error" ? "text-red-600" : "text-green-600"}`}>
            {message.text}
          </p>
        )}

        <p className="text-sm text-neutral-500">
          Already have an account?{" "}
          <Link href="/login" className="underline">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}
