"use client";

import { formatDateRange, type Entry, type Photo } from "@timeline/shared";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type PhotoWithUrl = Photo & { url: string };
export type EntryWithSignedPhotos = Omit<Entry, "photos"> & { photos: PhotoWithUrl[] };

export function PublicEntryCard({
  entry,
  permalinkHref,
  defaultExpanded = false,
}: {
  entry: EntryWithSignedPhotos;
  permalinkHref?: string;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const label = entry.title || entry.body?.trim() || "Untitled entry";

  return (
    <div className="relative py-3 pl-8 pr-3">
      <span
        className={`absolute left-[5px] top-[18px] rounded-full border-2 border-white transition-all ${
          expanded ? "h-3 w-3 bg-blue-600" : "h-2.5 w-2.5 bg-neutral-900"
        }`}
      />

      <div className={expanded ? "-mx-3 rounded-lg bg-neutral-50 px-3 py-2 ring-1 ring-neutral-200" : ""}>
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
          </div>

          {!expanded && entry.photos.length > 0 && (
            <div className="flex gap-1.5">
              {entry.photos.slice(0, 3).map((photo) => (
                <div
                  key={photo.id}
                  className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-neutral-200"
                >
                  <Image src={photo.url} alt="" fill sizes="40px" className="object-cover" />
                </div>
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
                  <div key={photo.id} className="relative aspect-square overflow-hidden rounded">
                    <Image src={photo.url} alt="" fill sizes="200px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}

            {permalinkHref && (
              <Link href={permalinkHref} className="w-fit text-sm font-medium text-blue-600 hover:underline">
                Permalink
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
