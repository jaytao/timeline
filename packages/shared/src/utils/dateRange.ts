const DAY_MS = 24 * 60 * 60 * 1000;

/** Formats a start/end date pair for display, collapsing single-day entries. */
export function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  const startLabel = start.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  if (startDate === endDate) return startLabel;

  const sameYear = start.getFullYear() === end.getFullYear();
  const endLabel = end.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });

  return `${startLabel} – ${endLabel}`;
}

export function dateRangeSpanDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  return Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
}
