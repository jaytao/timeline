import { supabase } from "@/lib/supabase";
import { categoryColor, formatDateRange, getSignedPhotoUrl, type Entry } from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

function useSignedPhotoUrl(storagePath: string | undefined) {
  return useQuery({
    queryKey: ["photo-url", storagePath],
    queryFn: () => getSignedPhotoUrl(supabase, storagePath as string),
    staleTime: 1000 * 60 * 30,
    enabled: Boolean(storagePath),
  });
}

function Thumbnail({ storagePath, color }: { storagePath?: string; color: string }) {
  const { data: url } = useSignedPhotoUrl(storagePath);

  if (!storagePath) {
    return <View style={[styles.thumb, { backgroundColor: `${color}22` }]} />;
  }
  return <Image source={{ uri: url }} style={styles.thumb} contentFit="cover" />;
}

export function EntryCard({
  entry,
  showYear = true,
  showMonth = true,
}: {
  entry: Entry;
  showYear?: boolean;
  showMonth?: boolean;
}) {
  const label = entry.title || entry.body?.trim() || "Untitled entry";
  const description = entry.body?.trim() || entry.location || "";
  const startDate = new Date(`${entry.start_date}T00:00:00`);
  const year = startDate.getFullYear();
  const month = startDate.toLocaleString("en-US", { month: "short" });
  const color = categoryColor(entry.category);

  return (
    <Pressable style={styles.card} onPress={() => router.push(`/entry/${entry.id}`)}>
      <View style={styles.rail}>
        <View style={styles.dashedLine} />
        {showYear && <Text style={styles.year}>{year}</Text>}
        {showMonth && <Text style={styles.month}>{month.toUpperCase()}</Text>}
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>

      <View style={styles.content}>
        <View style={styles.collapsedRow}>
          <Thumbnail storagePath={entry.photos[0]?.storage_path} color={color} />
          <View style={styles.textCol}>
            <View style={styles.dateRow}>
              <Text style={styles.date}>{formatDateRange(entry.start_date, entry.end_date)}</Text>
              <Text style={styles.visibility}>{entry.is_public ? "🌐" : "🔒"}</Text>
            </View>
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>
                {label}
              </Text>
              {entry.is_important && <Text style={styles.star}>★</Text>}
            </View>
            {description !== "" && (
              <Text style={styles.description} numberOfLines={2}>
                {description}
              </Text>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", paddingBottom: 8 },
  rail: { width: 48, alignItems: "center", paddingTop: 6 },
  dashedLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    borderLeftWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d4d4d4",
  },
  year: {
    fontSize: 11,
    color: "#fff",
    fontWeight: "700",
    backgroundColor: "#171717",
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 2,
    overflow: "hidden",
  },
  month: {
    marginTop: 4,
    fontSize: 10,
    color: "#9ca3af",
    fontWeight: "600",
    letterSpacing: 0.5,
    backgroundColor: "#fff",
    paddingHorizontal: 3,
    overflow: "hidden",
  },
  dot: {
    marginTop: 8,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#fff",
  },
  content: { flex: 1, paddingBottom: 16 },
  collapsedRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: "#f0f0f0" },
  textCol: { flex: 1, gap: 2 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  date: { fontSize: 12, color: "#9ca3af" },
  visibility: { fontSize: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flexShrink: 1, fontSize: 16, fontWeight: "700", color: "#171717" },
  star: { color: "#f59e0b", fontSize: 13 },
  description: { fontSize: 14, color: "#9ca3af" },
});
