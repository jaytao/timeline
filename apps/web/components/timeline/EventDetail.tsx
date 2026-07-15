import { categoryColor, ENTRY_CATEGORIES, formatDateRange, type Entry, type Photo } from "@timeline/shared";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type PhotoWithUrl = Photo & { url: string };
export type EntryWithSignedPhotos = Omit<Entry, "photos"> & { photos: PhotoWithUrl[] };

function LocationPin() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden>
      <path
        d="M12 21c4-4 7-7.5 7-11a7 7 0 1 0-14 0c0 3.5 3 7 7 11Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * Full-page event view styled after the "event detail" mockup: a full-bleed
 * hero photo with an overlapping rounded content card. Shared visual language
 * with the mobile detail screen.
 */
export function EventDetail({
  entry,
  backHref,
  actions,
}: {
  entry: EntryWithSignedPhotos;
  backHref: string;
  actions?: ReactNode;
}) {
  const title = entry.title || entry.body?.trim() || "Untitled entry";
  const hero = entry.photos[0];
  const color = categoryColor(entry.category);
  const categoryLabel = ENTRY_CATEGORIES.find((c) => c.value === entry.category)?.label;

  return (
    <article className="mx-auto w-full max-w-xl overflow-hidden bg-white shadow-sm sm:my-6 sm:rounded-3xl sm:ring-1 sm:ring-neutral-200">
      <div className="relative h-72 w-full">
        {hero ? (
          <Image src={hero.url} alt="" fill sizes="576px" className="object-cover" priority />
        ) : (
          <div className="h-full w-full" style={{ backgroundColor: `${color}22` }} />
        )}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <Link
            href={backHref}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55"
            aria-label="Back"
          >
            ←
          </Link>
          {actions}
        </div>
      </div>

      <div className="relative -mt-6 rounded-t-3xl bg-white px-6 pb-10 pt-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {categoryLabel && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ backgroundColor: `${color}1f`, color }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
              {categoryLabel}
            </span>
          )}
          {entry.is_important && <span className="text-lg text-amber-500">★</span>}
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">{title}</h1>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-500">
          <span>{formatDateRange(entry.start_date, entry.end_date)}</span>
          {entry.location && (
            <span className="inline-flex items-center gap-1">
              <LocationPin />
              {entry.location}
            </span>
          )}
        </div>

        {entry.body && (
          <p className="mt-5 whitespace-pre-wrap text-justify leading-relaxed text-neutral-700">
            {entry.body}
          </p>
        )}

        {entry.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {entry.photos.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold text-neutral-900">Photos</h2>
            <div className="grid grid-cols-3 gap-2">
              {entry.photos.map((photo) => (
                <div key={photo.id} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100">
                  <Image src={photo.url} alt="" fill sizes="180px" className="object-cover" />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
