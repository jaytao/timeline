"use client";

import { createClient } from "@/lib/supabase/client";
import { copyToClipboard } from "@/lib/clipboard";
import { formatDateRange, getSignedPhotoUrl, type Entry } from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";

function useSignedPhotoUrl(storagePath: string) {
  return useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(createClient(), storagePath),
    staleTime: 1000 * 60 * 30,
  });
}

function EntryPhoto({ storagePath }: { storagePath: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);

  if (!url) return <div className="aspect-square animate-pulse rounded bg-neutral-200" />;

  return (
    <div className="relative aspect-square overflow-hidden rounded">
      <Image src={url} alt="" fill sizes="200px" className="object-cover" />
    </div>
  );
}

function EntryPhotoThumb({ storagePath }: { storagePath: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);

  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-neutral-200">
      {url && <Image src={url} alt="" fill sizes="40px" className="object-cover" />}
    </div>
  );
}

export function TimelineEntryCard({ entry, ownUsername }: { entry: Entry; ownUsername?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const label = entry.title || entry.body?.trim() || "Untitled entry";

  async function handleCopyLink() {
    if (!ownUsername) return;
    const url = `${window.location.origin}/u/${ownUsername}/${entry.id}`;
    await copyToClipboard(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative py-3 pl-8 pr-3">
      <span
        className={`absolute left-[5px] top-[18px] rounded-full border-2 border-white transition-all ${
          expanded ? "h-3 w-3 bg-blue-600" : "h-2.5 w-2.5 bg-neutral-900"
        }`}
      />

      <div
        className={
          expanded
            ? "-mx-3 rounded-lg bg-neutral-50 px-3 py-2 ring-1 ring-neutral-200"
            : ""
        }
      >
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex w-full flex-col gap-2 text-left"
        >
          <div className="flex items-baseline gap-3">
            <span className="shrink-0 text-sm text-neutral-500">
              {formatDateRange(entry.start_date, entry.end_date)}
            </span>
            <span className="truncate font-medium">{label}</span>
            {entry.is_public && (
              <span className="ml-auto shrink-0 rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">
                Public
              </span>
            )}
          </div>

          {!expanded && entry.photos.length > 0 && (
            <div className="flex gap-1.5">
              {entry.photos.slice(0, 3).map((photo) => (
                <EntryPhotoThumb key={photo.id} storagePath={photo.storage_path} />
              ))}
            </div>
          )}
        </button>

        {expanded && (
          <div className="mt-3 flex flex-col gap-3">
            {entry.body && (
              <p className="whitespace-pre-wrap text-justify text-neutral-700">{entry.body}</p>
            )}

            {entry.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {entry.photos.map((photo) => (
                  <EntryPhoto key={photo.id} storagePath={photo.storage_path} />
                ))}
              </div>
            )}

            <div className="flex items-center gap-4">
              <Link
                href={`/entry/${entry.id}/edit`}
                className="w-fit text-sm font-medium text-blue-600 hover:underline"
              >
                Edit entry
              </Link>

              {entry.is_public && ownUsername && (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-fit text-sm font-medium text-blue-600 hover:underline"
                >
                  {copied ? "Copied" : "Copy public link"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
