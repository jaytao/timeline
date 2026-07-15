"use client";

import { createClient } from "@/lib/supabase/client";
import { ENTRY_CATEGORIES, fetchEntriesPage, getSignedPhotoUrl } from "@timeline/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useRef, useState } from "react";
import { TimelineEntryCard } from "./TimelineEntryCard";
import { TimelineHeaderActions } from "./TimelineHeaderActions";
import { fetchPublicFeedPage } from "./publicFeed.actions";
import type { FeedPage } from "./feed";

const TABS = [{ value: undefined as string | undefined, label: "All" }, ...ENTRY_CATEGORIES];

/**
 * The one and only timeline list. `variant` selects which entries load and how
 * their thumbnails get signed; everything below the data layer - tabs, virtual
 * scrolling, year/month rail, cards - is identical for your own feed and for a
 * public profile.
 */
export type TimelineFeedProps =
  | { variant: "own"; userId: string; username?: string }
  | { variant: "public"; username: string; viewerAuthenticated: boolean };

export function TimelineFeed(props: TimelineFeedProps) {
  const supabase = createClient();
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined);

  const queryKey =
    props.variant === "own" ? ["entries", props.userId] : ["public-entries", props.username];

  async function fetchPage(cursor: string | null): Promise<FeedPage> {
    if (props.variant === "own") {
      const page = await fetchEntriesPage(supabase, props.userId, cursor);
      const entries = await Promise.all(
        page.entries.map(async (entry) => ({
          ...entry,
          thumbnailUrl: entry.photos[0]
            ? await getSignedPhotoUrl(supabase, entry.photos[0].storage_path)
            : null,
        })),
      );
      return { entries, nextCursor: page.nextCursor };
    }
    return fetchPublicFeedPage(props.username, cursor);
  }

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const allEntries = data?.pages.flatMap((page) => page.entries) ?? [];
  const entries = activeCategory
    ? allEntries.filter((entry) => entry.category === activeCategory)
    : allEntries;

  const activeLabel = TABS.find((tab) => tab.value === activeCategory)?.label ?? "All";

  const entryHref = (id: string) =>
    props.variant === "own" ? `/entry/${id}` : `/u/${props.username}/${id}`;

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 96,
    overscan: 8,
  });

  const virtualItems = virtualizer.getVirtualItems();

  useEffect(() => {
    const lastItem = virtualItems.at(-1);
    if (!lastItem) return;
    if (lastItem.index >= entries.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [virtualItems, entries.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {props.variant === "own" ? "My Timeline" : `@${props.username}`}
          </h1>
          <p className="text-sm text-neutral-400">{activeLabel} Events</p>
        </div>
        <TimelineHeaderActions
          username={props.username}
          mode={
            props.variant === "own" ? "owner" : props.viewerAuthenticated ? "authed" : "anon"
          }
        />
      </header>

      <div className="mt-4 flex gap-6 overflow-x-auto border-b">
        {TABS.map((tab) => {
          const active = tab.value === activeCategory;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActiveCategory(tab.value)}
              className={`relative whitespace-nowrap pb-2 text-sm transition-colors ${
                active ? "font-semibold text-neutral-900" : "text-neutral-400 hover:text-neutral-600"
              }`}
            >
              {tab.label}
              {active && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded bg-neutral-900" />}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <p className="mt-6 text-neutral-500">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="mt-6 text-neutral-500">
          {activeCategory
            ? "No events in this category yet."
            : props.variant === "own"
              ? "No entries yet. Create your first one."
              : "No public entries yet."}
        </p>
      ) : (
        <div ref={parentRef} className="mt-4 flex-1 overflow-auto">
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            <div
              className="absolute top-0 border-l border-dashed border-neutral-300"
              style={{ left: 28, height: virtualizer.getTotalSize() }}
            />

            {virtualItems.map((virtualRow) => {
              const entry = entries[virtualRow.index];
              const previous = entries[virtualRow.index - 1];
              const showYear = !previous || previous.start_date.slice(0, 4) !== entry.start_date.slice(0, 4);
              const showMonth = !previous || previous.start_date.slice(0, 7) !== entry.start_date.slice(0, 7);
              return (
                <div
                  key={entry.id}
                  ref={virtualizer.measureElement}
                  data-index={virtualRow.index}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <TimelineEntryCard
                    entry={entry}
                    href={entryHref(entry.id)}
                    showYear={showYear}
                    showMonth={showMonth}
                    showVisibility={props.variant === "own"}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
