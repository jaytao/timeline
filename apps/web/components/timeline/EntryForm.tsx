"use client";

import { createClient } from "@/lib/supabase/client";
import {
  ENTRY_CATEGORIES,
  createEntry,
  entryFormSchema,
  getSignedPhotoUrl,
  parseTags,
  updateEntry,
  uploadPhoto,
  type Entry,
} from "@timeline/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-green-500" : "bg-neutral-300"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

function ExistingPhotoThumb({ storagePath }: { storagePath: string }) {
  const supabase = createClient();
  const { data: url } = useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath),
    staleTime: 1000 * 60 * 30,
  });

  if (!url) return <div className="aspect-square w-full animate-pulse rounded-lg bg-neutral-200" />;

  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not worth Next/Image optimization
  return <img src={url} alt="" className="aspect-square w-full rounded-lg object-cover" />;
}

export function EntryForm({ userId, entry }: { userId: string; entry?: Entry }) {
  const router = useRouter();
  const isEditing = Boolean(entry);

  const [title, setTitle] = useState(entry?.title ?? "");
  const [category, setCategory] = useState<string | undefined>(entry?.category ?? undefined);
  const [startDate, setStartDate] = useState(entry?.start_date ?? todayIso());
  const [isRange, setIsRange] = useState(entry ? entry.end_date !== entry.start_date : false);
  const [endDate, setEndDate] = useState(entry?.end_date ?? todayIso());
  const [location, setLocation] = useState(entry?.location ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [tagsInput, setTagsInput] = useState(entry?.tags?.join(", ") ?? "");
  const [isPublic, setIsPublic] = useState(entry?.is_public ?? false);
  const [isImportant, setIsImportant] = useState(entry?.is_important ?? false);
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

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!startDate) {
      setError("Date is required.");
      return;
    }
    if (!body.trim() && files.length === 0 && existingPhotoCount === 0) {
      setError("Add a description or at least one photo.");
      return;
    }

    const parsed = entryFormSchema.safeParse({
      title: title.trim(),
      body: body || undefined,
      startDate,
      endDate: isRange ? endDate : startDate,
      location: location || undefined,
      category: category || undefined,
      tags: parseTags(tagsInput),
      isPublic,
      isImportant,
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
    <form onSubmit={handleSubmit} className="flex flex-col">
      <header className="flex items-center justify-between border-b pb-3">
        <Link href="/timeline" className="text-2xl leading-none text-neutral-700 hover:text-black">
          ‹
        </Link>
        <h1 className="text-base font-semibold">{isEditing ? "Edit event" : "Add event"}</h1>
        <button
          type="submit"
          disabled={submitting}
          className="text-sm font-semibold text-blue-600 disabled:opacity-50"
        >
          {submitting ? "..." : "Save"}
        </button>
      </header>

      <div className="flex flex-col gap-2 pt-4">
        {error && <p className="text-sm text-red-600">{error}</p>}

        <label className="mt-2 text-sm font-semibold">Title *</label>
        <input
          placeholder="Give this event a name"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="rounded-lg border bg-neutral-50 px-3 py-2"
        />

        <label className="mt-4 text-sm font-semibold">Event type</label>
        <div className="flex flex-wrap gap-2">
          {ENTRY_CATEGORIES.map((option) => {
            const selected = category === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setCategory(selected ? undefined : option.value)}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                  selected
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <label className="mt-4 text-sm font-semibold">Date *</label>
        <div className="flex gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="flex-[1.3] rounded-lg border bg-neutral-50 px-3 py-2"
          />
          <input
            placeholder="Location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="flex-1 rounded-lg border bg-neutral-50 px-3 py-2"
          />
        </div>
        <label className="mt-1 flex items-center gap-2 text-sm text-neutral-600">
          <input type="checkbox" checked={isRange} onChange={(event) => setIsRange(event.target.checked)} />
          This spans multiple days
        </label>
        {isRange && (
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="rounded-lg border bg-neutral-50 px-3 py-2"
          />
        )}

        <label className="mt-4 text-sm font-semibold">Description</label>
        <textarea
          placeholder="Write about this event..."
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={4}
          className="rounded-lg border bg-neutral-50 px-3 py-2"
        />

        <label className="mt-4 text-sm font-semibold">Photos</label>
        <div className="grid grid-cols-3 gap-2">
          {entry?.photos.map((photo) => (
            <ExistingPhotoThumb key={photo.id} storagePath={photo.storage_path} />
          ))}
          {previewUrls.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element -- local blob: preview, not remote/optimizable
            <img
              key={url}
              src={url}
              alt={`Selected photo ${index + 1}`}
              className="aspect-square w-full rounded-lg object-cover"
            />
          ))}
          <label
            htmlFor="photo-input"
            className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border bg-neutral-50 text-neutral-500 hover:bg-neutral-100"
          >
            <span className="text-2xl leading-none">＋</span>
            <span className="text-xs">Add photo</span>
          </label>
        </div>
        <input
          id="photo-input"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => setFiles((prev) => [...prev, ...Array.from(event.target.files ?? [])])}
        />

        <label className="mt-4 text-sm font-semibold">Tags</label>
        <input
          placeholder="love, wedding, travel"
          value={tagsInput}
          onChange={(event) => setTagsInput(event.target.value)}
          className="rounded-lg border bg-neutral-50 px-3 py-2"
        />

        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm">Make public</span>
          <Switch checked={isPublic} onChange={setIsPublic} />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm">Set as important event</span>
          <Switch checked={isImportant} onChange={setIsImportant} />
        </div>
      </div>
    </form>
  );
}
