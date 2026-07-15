import { supabase } from "@/lib/supabase";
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
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useQuery } from "@tanstack/react-query";
import { Image as ExpoImage } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function toIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ExistingPhotoThumb({ storagePath }: { storagePath: string }) {
  const { data: url } = useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath),
    staleTime: 1000 * 60 * 30,
  });

  return <ExpoImage source={{ uri: url }} style={styles.thumb} contentFit="cover" />;
}

export function EntryForm({ entry }: { entry?: Entry }) {
  const isEditing = Boolean(entry);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [category, setCategory] = useState<string | undefined>(entry?.category ?? undefined);
  const [startDate, setStartDate] = useState(entry?.start_date ?? toIso(new Date()));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [location, setLocation] = useState(entry?.location ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [tagsInput, setTagsInput] = useState(entry?.tags?.join(", ") ?? "");
  const [isPublic, setIsPublic] = useState(entry?.is_public ?? false);
  const [isImportant, setIsImportant] = useState(entry?.is_important ?? false);
  const [assets, setAssets] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function pickImages() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) setAssets((prev) => [...prev, ...result.assets]);
  }

  function onDateChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (event.type === "set" && selected) setStartDate(toIso(selected));
  }

  async function handleSubmit() {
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
    if (!body.trim() && assets.length === 0 && existingPhotoCount === 0) {
      setError("Add a description or at least one photo.");
      return;
    }

    const parsed = entryFormSchema.safeParse({
      title: title.trim(),
      body: body || undefined,
      startDate,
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

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const savedEntry = entry
        ? await updateEntry(supabase, entry.id, parsed.data)
        : await createEntry(supabase, user.id, parsed.data);

      for (const [index, asset] of assets.entries()) {
        const response = await fetch(asset.uri);
        const bytes = await response.arrayBuffer();
        const ext = asset.uri.split(".").pop() ?? "jpg";

        await uploadPhoto(supabase, {
          userId: user.id,
          entryId: savedEntry.id,
          file: bytes,
          ext,
          contentType: asset.mimeType ?? "image/jpeg",
          width: asset.width,
          height: asset.height,
          position: existingPhotoCount + index,
        });
      }

      router.replace("/(tabs)/timeline");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.headerBack}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isEditing ? "Edit event" : "Add event"}</Text>
        <Pressable onPress={handleSubmit} disabled={submitting} hitSlop={12}>
          <Text style={styles.headerSave}>{submitting ? "..." : "Save"}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="Give this event a name"
          placeholderTextColor="#9ca3af"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Event type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {ENTRY_CATEGORIES.map((option) => {
            const selected = category === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setCategory(selected ? undefined : option.value)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.label}>Date *</Text>
        <View style={styles.dateRow}>
          <Pressable style={[styles.input, styles.dateField]} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>{formatDisplayDate(startDate)}</Text>
          </Pressable>
          <TextInput
            style={[styles.input, styles.locationField]}
            placeholder="Location"
            placeholderTextColor="#9ca3af"
            value={location}
            onChangeText={setLocation}
          />
        </View>
        {showDatePicker && (
          <DateTimePicker
            value={new Date(`${startDate}T00:00:00`)}
            mode="date"
            onChange={onDateChange}
          />
        )}

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Write about this event..."
          placeholderTextColor="#9ca3af"
          value={body}
          onChangeText={setBody}
          multiline
        />

        <Text style={styles.label}>Photos</Text>
        <View style={styles.photoGrid}>
          {entry?.photos.map((photo) => (
            <ExistingPhotoThumb key={photo.id} storagePath={photo.storage_path} />
          ))}
          {assets.map((asset) => (
            <ExpoImage
              key={asset.assetId ?? asset.uri}
              source={{ uri: asset.uri }}
              style={styles.thumb}
              contentFit="cover"
            />
          ))}
          <Pressable style={styles.addTile} onPress={pickImages}>
            <Text style={styles.addTileIcon}>＋</Text>
            <Text style={styles.addTileLabel}>Add photo</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Tags</Text>
        <TextInput
          style={styles.input}
          placeholder="love, wedding, travel"
          placeholderTextColor="#9ca3af"
          autoCapitalize="none"
          value={tagsInput}
          onChangeText={setTagsInput}
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Make public</Text>
          <Switch value={isPublic} onValueChange={setIsPublic} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Set as important event</Text>
          <Switch value={isImportant} onValueChange={setIsImportant} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e5e5e5",
  },
  headerBack: { fontSize: 28, color: "#171717", width: 40 },
  headerTitle: { fontSize: 17, fontWeight: "600" },
  headerSave: { fontSize: 16, fontWeight: "600", color: "#2563eb", width: 40, textAlign: "right" },
  container: { padding: 16, gap: 8, paddingBottom: 48 },
  label: { fontSize: 15, fontWeight: "600", marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#fafafa",
    color: "#171717",
  },
  dateText: { color: "#171717" },
  textarea: { minHeight: 100, textAlignVertical: "top" },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    borderWidth: 1,
    borderColor: "#e5e5e5",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#fafafa",
  },
  chipSelected: { backgroundColor: "#171717", borderColor: "#171717" },
  chipText: { fontSize: 14, color: "#404040" },
  chipTextSelected: { color: "#fff" },
  dateRow: { flexDirection: "row", gap: 8 },
  dateField: { flex: 1.3, justifyContent: "center" },
  locationField: { flex: 1 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  thumb: { width: "31%", aspectRatio: 1, borderRadius: 8, backgroundColor: "#f0f0f0" },
  addTile: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e5e5",
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addTileIcon: { fontSize: 22, color: "#737373" },
  addTileLabel: { fontSize: 12, color: "#737373" },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },
  switchLabel: { fontSize: 15 },
  error: { color: "#dc2626", marginBottom: 4 },
});
