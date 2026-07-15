import { z } from "zod";

/** Selectable event categories, shared across web and mobile. */
export const ENTRY_CATEGORIES = [
  { value: "career", label: "Career", color: "#3b82f6" },
  { value: "family", label: "Family", color: "#f43f5e" },
  { value: "health", label: "Health", color: "#22c55e" },
  { value: "finance", label: "Finance", color: "#f59e0b" },
  { value: "travel", label: "Travel", color: "#8b5cf6" },
  { value: "milestone", label: "Milestone", color: "#0ea5e9" },
  { value: "other", label: "Other", color: "#6b7280" },
] as const;

export type EntryCategory = (typeof ENTRY_CATEGORIES)[number]["value"];

/** The accent color for an entry's category dot; falls back to a neutral blue. */
export function categoryColor(value?: string | null): string {
  return ENTRY_CATEGORIES.find((category) => category.value === value)?.color ?? "#3b82f6";
}

export const entryFormSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
    body: z.string().trim().max(20_000).optional(),
    startDate: z.string().date(),
    endDate: z.string().date().optional(),
    location: z.string().trim().max(200).optional(),
    category: z.string().trim().max(50).optional(),
    tags: z.array(z.string().trim().min(1)).max(20).optional(),
    isPublic: z.boolean().default(false),
    isImportant: z.boolean().default(false),
  })
  .transform((entry) => ({
    ...entry,
    endDate: entry.endDate ?? entry.startDate,
  }))
  .refine((entry) => entry.endDate >= entry.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

// Note: an entry also needs at least a body or an attached photo, but photo
// count isn't known to this form schema (photos are uploaded separately) -
// callers should enforce "body or photos.length > 0" before submitting.
//
// `title` is optional at the schema level so the existing web form is
// unaffected; the mobile "add event" form enforces title as required in its
// own validation.

export type EntryFormInput = z.input<typeof entryFormSchema>;
export type EntryFormValues = z.output<typeof entryFormSchema>;

/** Parses a comma-separated tag string into a trimmed, de-duplicated array. */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  for (const raw of input.split(",")) {
    const tag = raw.trim();
    if (tag) seen.add(tag);
  }
  return [...seen];
}
