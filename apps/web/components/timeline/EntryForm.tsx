"use client";

import { createClient } from "@/lib/supabase/client";
import {
  createEntry,
  entryFormSchema,
  getSignedPhotoUrl,
  updateEntry,
  uploadPhoto,
  type Entry,
} from "@timeline/shared";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function ExistingPhotoThumb({ storagePath }: { storagePath: string }) {
  const supabase = createClient();
  const { data: url } = useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath),
    staleTime: 1000 * 60 * 30,
  });

  if (!url) return <div className="h-20 w-20 animate-pulse rounded bg-neutral-200" />;

  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not worth Next/Image optimization
  return <img src={url} alt="" className="h-20 w-20 rounded object-cover" />;
}

export function EntryForm({ userId, entry }: { userId: string; entry?: Entry }) {
  const router = useRouter();
  const isEditing = Boolean(entry);

  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [startDate, setStartDate] = useState(entry?.start_date ?? todayIso());
  const [isRange, setIsRange] = useState(entry ? entry.end_date !== entry.start_date : false);
  const [endDate, setEndDate] = useState(entry?.end_date ?? todayIso());
  const [isPublic, setIsPublic] = useState(entry?.is_public ?? false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const previewUrls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const existingPhotoCount = entry?.photos.length ?? 0;
    if (!body.trim() && files.length === 0 && existingPhotoCount === 0) {
      setError("Add a diary entry or at least one photo.");
      return;
    }

    const parsed = entryFormSchema.safeParse({
      title: title || undefined,
      body: body || undefined,
      startDate,
      endDate: isRange ? endDate : startDate,
      isPublic,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid entry");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    try {
      const savedEntry = entry
        ? await updateEntry(supabase, entry.id, parsed.data)
        : await createEntry(supabase, userId, parsed.data);

      for (const [index, file] of files.entries()) {
        const ext = file.name.split(".").pop() ?? "jpg";
        await uploadPhoto(supabase, {
          userId,
          entryId: savedEntry.id,
          file,
          ext,
          contentType: file.type,
          position: existingPhotoCount + index,
        });
      }

      router.push("/timeline");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input
        placeholder="Title (optional)"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="rounded border px-3 py-2"
      />

      <textarea
        placeholder="Write about this day..."
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={6}
        className="rounded border px-3 py-2"
      />

      <div className="flex items-center gap-3">
        <label className="flex flex-col text-sm">
          Start date
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="rounded border px-3 py-2"
          />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isRange} onChange={(event) => setIsRange(event.target.checked)} />
          This spans multiple days
        </label>
      </div>

      {isRange && (
        <label className="flex flex-col text-sm">
          End date
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="rounded border px-3 py-2"
          />
        </label>
      )}

      {entry && entry.photos.length > 0 && (
        <div>
          <p className="mb-2 text-sm text-neutral-500">Existing photos</p>
          <div className="flex flex-wrap gap-2">
            {entry.photos.map((photo) => (
              <ExistingPhotoThumb key={photo.id} storagePath={photo.storage_path} />
            ))}
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="photo-input"
          className="inline-flex w-fit cursor-pointer items-center gap-2 rounded border-2 border-neutral-900 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white"
        >
          {isEditing ? "Add more photos" : "Choose photos"}
        </label>
        <input
          id="photo-input"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
        />
        {previewUrls.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {previewUrls.map((url, index) => (
              // eslint-disable-next-line @next/next/no-img-element -- local blob: preview, not a remote/optimizable image
              <img
                key={url}
                src={url}
                alt={`Selected photo ${index + 1}`}
                className="h-20 w-20 rounded object-cover"
              />
            ))}
          </div>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        Make this entry public
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {submitting ? "Saving..." : isEditing ? "Save changes" : "Save entry"}
      </button>
    </form>
  );
}
