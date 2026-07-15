import { categoryColor, formatDateRange } from "@timeline/shared";
import Link from "next/link";
import Image from "next/image";
import type { FeedEntry } from "./feed";

function VisibilityIcon({ isPublic }: { isPublic: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0 text-neutral-400"
      role="img"
      aria-label={isPublic ? "Public" : "Private"}
    >
      <title>{isPublic ? "Public" : "Private"}</title>
      {isPublic ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18" />
        </>
      ) : (
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </>
      )}
    </svg>
  );
}

function Thumbnail({ url, color }: { url: string | null; color: string }) {
  if (!url) {
    return <div className="h-16 w-16 shrink-0 rounded-xl" style={{ backgroundColor: `${color}22` }} />;
  }

  return (
    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
      <Image src={url} alt="" fill sizes="64px" className="object-cover" />
    </div>
  );
}

export function TimelineEntryCard({
  entry,
  href,
  showYear = true,
  showMonth = true,
  showVisibility = false,
}: {
  entry: FeedEntry;
  href: string;
  showYear?: boolean;
  showMonth?: boolean;
  showVisibility?: boolean;
}) {
  const label = entry.title || entry.body?.trim() || "Untitled entry";
  const description = entry.body?.trim() || entry.location || "";
  const startDate = new Date(`${entry.start_date}T00:00:00`);
  const year = startDate.getFullYear();
  const month = startDate.toLocaleString("en-US", { month: "short" });
  const color = categoryColor(entry.category);

  return (
    <div className="flex gap-3">
      <div className="flex w-14 shrink-0 flex-col items-center pt-1">
        {showYear && (
          <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
            {year}
          </span>
        )}
        {showMonth && (
          <span className="mt-1 bg-white px-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            {month}
          </span>
        )}
        <span
          className="mt-2 h-3 w-3 rounded-full border-2 border-white"
          style={{ backgroundColor: color }}
        />
      </div>

      <div className="min-w-0 flex-1 pb-4">
        <Link
          href={href}
          className="-mx-2 flex items-start gap-3 rounded-xl px-2 py-1 transition-colors hover:bg-neutral-50"
        >
          <Thumbnail url={entry.thumbnailUrl} color={color} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span>{formatDateRange(entry.start_date, entry.end_date)}</span>
              {showVisibility && <VisibilityIcon isPublic={entry.is_public} />}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold">{label}</span>
              {entry.is_important && <span className="text-sm text-amber-500">★</span>}
            </div>
            {description !== "" && (
              <p className="mt-0.5 line-clamp-2 text-sm text-neutral-400">{description}</p>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}
