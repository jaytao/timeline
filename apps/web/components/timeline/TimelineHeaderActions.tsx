"use client";

import { copyToClipboard } from "@/lib/clipboard";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

const ghost =
  "flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200";
const primary =
  "flex h-9 w-9 items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px]"
      aria-hidden
    >
      {children}
    </svg>
  );
}

/**
 * The viewer's global app navigation, shown on every timeline. It always
 * reflects the *logged-in viewer*, never the profile being viewed - so the
 * public profile is part of the app (like viewing someone on Instagram while
 * signed in), not a dead-end page.
 *
 * - `owner`  - your own timeline: no "home" (you're already there).
 * - `authed` - someone else's profile while signed in: adds a "home" button.
 * - `anon`   - signed out: only the copy-link plus a sign-in call to action.
 *
 * `username` is the profile whose shareable link the copy button copies.
 */
export function TimelineHeaderActions({
  username,
  mode,
}: {
  username?: string;
  mode: "owner" | "authed" | "anon";
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const signedIn = mode === "owner" || mode === "authed";

  async function copyProfileLink() {
    if (!username) return;
    await copyToClipboard(`${window.location.origin}/u/${username}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      {username && (
        <button
          type="button"
          onClick={copyProfileLink}
          className={`${ghost} ${copied ? "text-green-600" : ""}`}
          title={copied ? "Copied!" : "Copy profile link"}
          aria-label="Copy profile link"
        >
          {copied ? (
            <Icon>
              <path d="M20 6 9 17l-5-5" />
            </Icon>
          ) : (
            <Icon>
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </Icon>
          )}
        </button>
      )}

      {mode === "authed" && (
        <Link href="/timeline" className={ghost} title="My timeline" aria-label="My timeline">
          <Icon>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
          </Icon>
        </Link>
      )}

      {signedIn && (
        <>
          <Link href="/profile" className={ghost} title="Profile" aria-label="Profile">
            <Icon>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </Icon>
          </Link>

          <button type="button" onClick={signOut} className={ghost} title="Sign out" aria-label="Sign out">
            <Icon>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </Icon>
          </button>

          <Link href="/entry/new" className={primary} title="New entry" aria-label="New entry">
            <Icon>
              <path d="M12 5v14M5 12h14" />
            </Icon>
          </Link>
        </>
      )}

      {mode === "anon" && (
        <Link
          href="/login"
          className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
