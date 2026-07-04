import type { SupabaseClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";
import type { Database } from "../types/database";
import type { Photo } from "../types/entry";

type Client = SupabaseClient<Database>;

export const PHOTOS_BUCKET = "photos";

export function photoStoragePath(userId: string, entryId: string, photoId: string, ext: string) {
  return `${userId}/${entryId}/${photoId}.${ext}`;
}

/** Uploads raw photo bytes and records the corresponding `photos` row. */
export async function uploadPhoto(
  client: Client,
  params: {
    userId: string;
    entryId: string;
    file: Blob | ArrayBuffer;
    ext: string;
    contentType: string;
    width?: number;
    height?: number;
    position?: number;
    takenAt?: string;
  },
): Promise<Photo> {
  const photoId = uuidv4();
  const storagePath = photoStoragePath(params.userId, params.entryId, photoId, params.ext);

  const { error: uploadError } = await client.storage
    .from(PHOTOS_BUCKET)
    .upload(storagePath, params.file, { contentType: params.contentType, upsert: false });

  if (uploadError) throw uploadError;

  const { data, error } = await client
    .from("photos")
    .insert({
      id: photoId,
      entry_id: params.entryId,
      storage_path: storagePath,
      width: params.width ?? null,
      height: params.height ?? null,
      position: params.position ?? 0,
      taken_at: params.takenAt ?? null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as Photo;
}

export async function deletePhoto(client: Client, photo: Photo): Promise<void> {
  const { error: storageError } = await client.storage
    .from(PHOTOS_BUCKET)
    .remove([photo.storage_path]);
  if (storageError) throw storageError;

  const { error } = await client.from("photos").delete().eq("id", photo.id);
  if (error) throw error;
}

/** Signs a private photo path for temporary display (own photos only, RLS-enforced). */
export async function getSignedPhotoUrl(
  client: Client,
  storagePath: string,
  expiresInSeconds = 3600,
): Promise<string> {
  const { data, error } = await client.storage
    .from(PHOTOS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error) throw error;
  return data.signedUrl;
}
