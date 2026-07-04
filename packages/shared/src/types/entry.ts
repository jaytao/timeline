import type { Database } from "./database";

export type Photo = Database["public"]["Tables"]["photos"]["Row"];

export type Entry = Database["public"]["Tables"]["entries"]["Row"] & {
  photos: Photo[];
};

export function isDateRange(entry: Pick<Entry, "start_date" | "end_date">): boolean {
  return entry.end_date !== entry.start_date;
}
