"use client";

import { copyToClipboard } from "@/lib/clipboard";
import Link from "next/link";
import { useState } from "react";

const buttonClass =
  "flex h-9 items-center justify-center rounded-full bg-black/35 px-3 text-sm text-white backdrop-blur-sm transition hover:bg-black/55";

export function EventDetailActions({
  editHref,
  sharePath,
}: {
  editHref: string;
  sharePath?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!sharePath) return;
    await copyToClipboard(`${window.location.origin}${sharePath}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      {sharePath && (
        <button type="button" onClick={handleCopy} className={buttonClass}>
          {copied ? "Copied" : "Share"}
        </button>
      )}
      <Link href={editHref} className={buttonClass}>
        Edit
      </Link>
    </div>
  );
}
