import { supabase } from "@/lib/supabase";
import {
  createEntry,
  entryFormSchema,
  getSignedPhotoUrl,
  updateEntry,
  uploadPhoto,
  type Entry,
} from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import { Image as ExpoImage } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Button, Image, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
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
  const [body, setBody] = useState(entry?.body ?? "");
  const [startDate] = useState(entry?.start_date ?? todayIso());
  const [isPublic, setIsPublic] = useState(entry?.is_public ?? false);
  const [assets, setAssets] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function pickImages() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) setAssets(result.assets);
  }

  async function handleSubmit() {
    setError(null);
    const existingPhotoCount = entry?.photos.length ?? 0;

    if (!body.trim() && assets.length === 0 && existingPhotoCount === 0) {
      setError("Add a diary entry or at least one photo.");
      return;
    }

    const parsed = entryFormSchema.safeParse({
      title: title || undefined,
      body: body || undefined,
      startDate,
      isPublic,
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
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{isEditing ? "Edit entry" : "New entry"}</Text>

      <TextInput style={styles.input} placeholder="Title (optional)" value={title} onChangeText={setTitle} />
      <TextInput
        style={[styles.input, styles.textarea]}
        placeholder="Write about this day..."
        value={body}
        onChangeText={setBody}
        multiline
      />

      {entry && entry.photos.length > 0 && (
        <View>
          <Text style={styles.label}>Existing photos</Text>
          <View style={styles.photoRow}>
            {entry.photos.map((photo) => (
              <ExistingPhotoThumb key={photo.id} storagePath={photo.storage_path} />
            ))}
          </View>
        </View>
      )}

      <Button title={isEditing ? "Add more photos" : "Add photos"} onPress={pickImages} />

      {assets.length > 0 && (
        <View style={styles.photoRow}>
          {assets.map((asset) => (
            <Image key={asset.assetId ?? asset.uri} source={{ uri: asset.uri }} style={styles.thumb} />
          ))}
        </View>
      )}

      <View style={styles.switchRow}>
        <Text>Make this entry public</Text>
        <Switch value={isPublic} onValueChange={setIsPublic} />
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={submitting ? "Saving..." : isEditing ? "Save changes" : "Save entry"}
        onPress={handleSubmit}
        disabled={submitting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: "600" },
  label: { fontSize: 13, color: "#737373", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12 },
  textarea: { minHeight: 120, textAlignVertical: "top" },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  error: { color: "#dc2626" },
});
