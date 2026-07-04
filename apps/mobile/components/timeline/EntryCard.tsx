import { supabase } from "@/lib/supabase";
import { formatDateRange, getSignedPhotoUrl, type Entry } from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";

function useSignedPhotoUrl(storagePath: string) {
  return useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath),
    staleTime: 1000 * 60 * 30,
  });
}

function EntryPhoto({ storagePath }: { storagePath: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);
  return <Image source={{ uri: url }} style={styles.photo} contentFit="cover" />;
}

function EntryPhotoThumb({ storagePath }: { storagePath: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);
  return <Image source={{ uri: url }} style={styles.thumb} contentFit="cover" />;
}

export function EntryCard({ entry, ownUsername }: { entry: Entry; ownUsername?: string }) {
  const [expanded, setExpanded] = useState(false);
  const label = entry.title || entry.body?.trim() || "Untitled entry";

  function handleShare() {
    const webUrl = process.env.EXPO_PUBLIC_WEB_URL;
    if (!webUrl || !ownUsername) return;
    Share.share({ message: `${webUrl}/u/${ownUsername}/${entry.id}` });
  }

  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={styles.line} />
        <View style={[styles.dot, expanded && styles.dotExpanded]} />
      </View>

      <Pressable
        style={[styles.content, expanded && styles.contentExpanded]}
        onPress={() => setExpanded((value) => !value)}
      >
        <View style={styles.headerRow}>
          <Text style={styles.date}>{formatDateRange(entry.start_date, entry.end_date)}</Text>
          <Text style={styles.title} numberOfLines={expanded ? undefined : 1}>
            {label}
          </Text>
          {entry.is_public && <Text style={styles.badge}>Public</Text>}
        </View>

        {!expanded && entry.photos.length > 0 && (
          <View style={styles.thumbRow}>
            {entry.photos.slice(0, 3).map((photo) => (
              <EntryPhotoThumb key={photo.id} storagePath={photo.storage_path} />
            ))}
          </View>
        )}

        {expanded && (
          <View style={styles.expandedContent}>
            {entry.body && <Text style={styles.body}>{entry.body}</Text>}

            {entry.photos.length > 0 && (
              <View style={styles.photoGrid}>
                {entry.photos.map((photo) => (
                  <EntryPhoto key={photo.id} storagePath={photo.storage_path} />
                ))}
              </View>
            )}

            <View style={styles.linkRow}>
              <Pressable onPress={() => router.push(`/entry/${entry.id}/edit`)}>
                <Text style={styles.editLink}>Edit entry</Text>
              </Pressable>

              {entry.is_public && ownUsername && (
                <Pressable onPress={handleShare}>
                  <Text style={styles.editLink}>Share</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", paddingBottom: 20 },
  rail: { width: 24, alignItems: "center" },
  line: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "#e5e5e5" },
  dot: {
    marginTop: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#171717",
    borderWidth: 2,
    borderColor: "#fff",
  },
  dotExpanded: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#2563eb",
  },
  content: { flex: 1, paddingLeft: 8 },
  contentExpanded: {
    marginLeft: -8,
    paddingLeft: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#fafafa",
  },
  headerRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  date: { color: "#737373", fontSize: 13, flexShrink: 0 },
  title: { fontSize: 15, fontWeight: "600", flexShrink: 1 },
  badge: {
    marginLeft: "auto",
    backgroundColor: "#f5f5f5",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 12,
    color: "#737373",
  },
  thumbRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  thumb: { width: 40, height: 40, borderRadius: 6, backgroundColor: "#f0f0f0" },
  expandedContent: { marginTop: 8, gap: 8 },
  body: { fontSize: 15, color: "#404040", textAlign: "justify" },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  photo: { width: 96, height: 96, borderRadius: 8, backgroundColor: "#f0f0f0" },
  editLink: { fontSize: 14, fontWeight: "500", color: "#2563eb" },
  linkRow: { flexDirection: "row", gap: 20 },
});
