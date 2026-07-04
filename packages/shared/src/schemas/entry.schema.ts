import { z } from "zod";

export const entryFormSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
    body: z.string().trim().max(20_000).optional(),
    startDate: z.string().date(),
    endDate: z.string().date().optional(),
    isPublic: z.boolean().default(false),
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

export type EntryFormInput = z.input<typeof entryFormSchema>;
export type EntryFormValues = z.output<typeof entryFormSchema>;
