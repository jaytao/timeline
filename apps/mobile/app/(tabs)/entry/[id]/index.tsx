import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import {
  categoryColor,
  ENTRY_CATEGORIES,
  fetchEntryById,
  formatDateRange,
  getSignedPhotoUrl,
  type Entry,
} from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HERO_HEIGHT = 300;
const GRID_GAP = 6;

function useSignedPhotoUrl(storagePath: string | undefined) {
  return useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath as string),
    staleTime: 1000 * 60 * 30,
    enabled: Boolean(storagePath),
  });
}

function Hero({ storagePath, color }: { storagePath?: string; color: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);
  if (!storagePath) return <View style={[styles.hero, { backgroundColor: `${color}22` }]} />;
  return <Image source={{ uri: url }} style={styles.hero} contentFit="cover" />;
}

function PhotoTile({ storagePath, size }: { storagePath: string; size: number }) {
  const { data: url } = useSignedPhotoUrl(storagePath);
  return (
    <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: 12 }} contentFit="cover" />
  );
}

export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();

  const { data: entry, isLoading } = useQuery({
    queryKey: ["entry", id],
    queryFn: () => fetchEntryById(supabase, id),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!entry || entry.user_id !== session?.user.id) {
    return (
      <View style={styles.center}>
        <Text>Entry not found.</Text>
      </View>
    );
  }

  return <EntryDetail entry={entry} />;
}

function EntryDetail({ entry }: { entry: Entry }) {
  const title = entry.title || entry.body?.trim() || "Untitled entry";
  const color = categoryColor(entry.category);
  const categoryLabel = ENTRY_CATEGORIES.find((c) => c.value === entry.category)?.label;
  const tileSize = (Dimensions.get("window").width - 40 - GRID_GAP * 2) / 3;

  function handleShare() {
    const webUrl = process.env.EXPO_PUBLIC_WEB_URL;
    if (!webUrl) return;
    Share.share({ message: `${webUrl}/entry/${entry.id}` });
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Hero storagePath={entry.photos[0]?.storage_path} color={color} />

        <View style={styles.card}>
          <View style={styles.badgeRow}>
            {categoryLabel && (
              <View style={[styles.categoryPill, { backgroundColor: `${color}1f` }]}>
                <View style={[styles.categoryDot, { backgroundColor: color }]} />
                <Text style={[styles.categoryText, { color }]}>{categoryLabel}</Text>
              </View>
            )}
            {entry.is_important && <Text style={styles.star}>★</Text>}
          </View>

          <Text style={styles.title}>{title}</Text>

          <View style={styles.metaRow}>
            <Text style={styles.meta}>{formatDateRange(entry.start_date, entry.end_date)}</Text>
            {entry.location ? <Text style={styles.meta}>📍 {entry.location}</Text> : null}
          </View>

          {entry.body ? <Text style={styles.body}>{entry.body}</Text> : null}

          {entry.tags.length > 0 && (
            <View style={styles.tagRow}>
              {entry.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {entry.photos.length > 0 && (
            <View style={styles.photoSection}>
              <Text style={styles.sectionTitle}>Photos</Text>
              <View style={styles.photoGrid}>
                {entry.photos.map((photo) => (
                  <PhotoTile key={photo.id} storagePath={photo.storage_path} size={tileSize} />
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <SafeAreaView edges={["top"]} style={styles.topBar} pointerEvents="box-none">
        <Pressable style={styles.iconButton} onPress={() => router.back()}>
          <Text style={styles.iconButtonText}>←</Text>
        </Pressable>
        <View style={styles.topBarActions}>
          {entry.is_public && (
            <Pressable style={styles.pillButton} onPress={handleShare}>
              <Text style={styles.pillButtonText}>Share</Text>
            </Pressable>
          )}
          <Pressable style={styles.pillButton} onPress={() => router.push(`/entry/${entry.id}/edit`)}>
            <Text style={styles.pillButtonText}>Edit</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  scroll: { paddingBottom: 40 },
  hero: { width: "100%", height: HERO_HEIGHT, backgroundColor: "#e5e5e5" },
  card: {
    marginTop: -24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryDot: { width: 7, height: 7, borderRadius: 4 },
  categoryText: { fontSize: 12, fontWeight: "600" },
  star: { color: "#f59e0b", fontSize: 18 },
  title: { fontSize: 24, fontWeight: "800", color: "#171717", letterSpacing: -0.3 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 8 },
  meta: { fontSize: 14, color: "#737373" },
  body: { marginTop: 18, fontSize: 15, lineHeight: 23, color: "#404040", textAlign: "justify" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  tag: { backgroundColor: "#f3f4f6", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 12, color: "#525252" },
  photoSection: { marginTop: 28 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#171717", marginBottom: 12 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  topBarActions: { flexDirection: "row", gap: 8 },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  iconButtonText: { fontSize: 20, color: "#fff", lineHeight: 22 },
  pillButton: {
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  pillButtonText: { fontSize: 14, color: "#fff", fontWeight: "500" },
});
