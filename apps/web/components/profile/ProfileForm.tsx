"use client";

import { createClient } from "@/lib/supabase/client";
import { copyToClipboard } from "@/lib/clipboard";
import { updateProfile, type Profile } from "@timeline/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [savedProfile, setSavedProfile] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const shareUrl =
    savedProfile.is_public && typeof window !== "undefined"
      ? `${window.location.origin}/u/${savedProfile.username}`
      : null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const supabase = createClient();

    try {
      const updated = await updateProfile(supabase, profile.id, {
        username,
        display_name: displayName || null,
        bio: bio || null,
        is_public: isPublic,
      });
      setSavedProfile(updated);
      router.refresh();
    } catch (submitError: unknown) {
      const code = (submitError as { code?: string })?.code;
      if (code === "23505") {
        setError("That username is taken.");
      } else {
        setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    await copyToClipboard(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Username
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
          className="rounded border px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Display name
        <input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          className="rounded border px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Bio
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={4}
          className="rounded border px-3 py-2"
        />
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        Make my profile public
      </label>

      {shareUrl && (
        <div className="flex items-center gap-2 rounded border bg-neutral-50 px-3 py-2 text-sm">
          <span className="truncate text-neutral-600">{shareUrl}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="ml-auto shrink-0 rounded border px-2 py-1 text-xs font-medium hover:bg-white"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
