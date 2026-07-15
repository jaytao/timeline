import type { Entry } from "@timeline/shared";

/**
 * An entry as rendered in a timeline list: the row only shows one thumbnail,
 * so we attach a single pre-signed URL rather than signing every photo. Signing
 * happens where the credentials allow it - client-side for your own feed,
 * server-side (service role) for someone else's public feed - but the card
 * component never has to care which.
 */
export type FeedEntry = Entry & { thumbnailUrl: string | null };

export interface FeedPage {
  entries: FeedEntry[];
  nextCursor: string | null;
}
