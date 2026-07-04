"use client";

import { createClient } from "@/lib/supabase/client";
import { fetchEntriesPage, fetchOwnProfile } from "@timeline/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useRef } from "react";
import { TimelineEntryCard } from "./TimelineEntryCard";

export function TimelineFeed({ userId }: { userId: string }) {
  const supabase = createClient();

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: ["entries", userId],
    queryFn: ({ pageParam }) => fetchEntriesPage(supabase, userId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const { data: ownProfile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchOwnProfile(supabase, userId),
  });

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 8,
  });

  useEffect(() => {
    const lastItem = virtualizer.getVirtualItems().at(-1);
    if (!lastItem) return;
    if (lastItem.index >= entries.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [virtualizer.getVirtualItems(), entries.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) return <p className="text-neutral-500">Loading...</p>;

  if (entries.length === 0) {
    return <p className="text-neutral-500">No entries yet. Create your first one.</p>;
  }

  return (
    <div ref={parentRef} className="flex-1 overflow-auto">
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        <div
          className="absolute w-px bg-neutral-200"
          style={{ left: 10, top: 0, height: virtualizer.getTotalSize() }}
        />

        {virtualizer.getVirtualItems().map((virtualRow) => {
          const entry = entries[virtualRow.index];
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
                paddingBottom: "1rem",
              }}
            >
              <TimelineEntryCard entry={entry} ownUsername={ownProfile?.username} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
