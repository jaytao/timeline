import { EntryCard } from "@/components/timeline/EntryCard";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import { ENTRY_CATEGORIES, fetchEntriesPage } from "@timeline/shared";
import { FlashList } from "@shopify/flash-list";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TABS = [{ value: undefined as string | undefined, label: "All" }, ...ENTRY_CATEGORIES];

export default function TimelineScreen() {
  const { session } = useSession();
  const userId = session?.user.id;
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ["entries", userId],
      queryFn: ({ pageParam }) => fetchEntriesPage(supabase, userId as string, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      enabled: Boolean(userId),
    });

  const allEntries = data?.pages.flatMap((page) => page.entries) ?? [];
  const entries = activeCategory
    ? allEntries.filter((entry) => entry.category === activeCategory)
    : allEntries;

  const activeLabel = TABS.find((tab) => tab.value === activeCategory)?.label ?? "All";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>My Timeline</Text>
          <Text style={styles.headerSubtitle}>{activeLabel} events</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconButton} onPress={() => router.push("/(tabs)/profile")}>
            <Text style={styles.iconButtonText}>☰</Text>
          </Pressable>
          <Pressable style={[styles.iconButton, styles.iconButtonPrimary]} onPress={() => router.push("/entry/new")}>
            <Text style={styles.iconButtonPrimaryText}>＋</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
        style={styles.tabScroll}
      >
        {TABS.map((tab) => {
          const active = tab.value === activeCategory;
          return (
            <Pressable key={tab.label} style={styles.tab} onPress={() => setActiveCategory(tab.value)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              {active && <View style={styles.tabIndicator} />}
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 32 }} />
      ) : (
        <FlashList
          data={entries}
          renderItem={({ item, index }) => {
            const previous = entries[index - 1];
            const showYear = !previous || previous.start_date.slice(0, 4) !== item.start_date.slice(0, 4);
            const showMonth = !previous || previous.start_date.slice(0, 7) !== item.start_date.slice(0, 7);
            return <EntryCard entry={item} showYear={showYear} showMonth={showMonth} />;
          }}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {activeCategory ? "No events in this category yet." : "No entries yet. Create your first one."}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerText: { gap: 2 },
  headerTitle: { fontSize: 26, fontWeight: "800", color: "#171717" },
  headerSubtitle: { fontSize: 14, color: "#9ca3af" },
  headerActions: { flexDirection: "row", gap: 8, alignItems: "center" },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f4f6",
  },
  iconButtonText: { fontSize: 16, color: "#404040" },
  iconButtonPrimary: { backgroundColor: "#171717" },
  iconButtonPrimaryText: { fontSize: 20, color: "#fff", lineHeight: 22 },
  tabScroll: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#e5e5e5" },
  tabRow: { paddingHorizontal: 20, gap: 22, alignItems: "flex-end" },
  tab: { alignItems: "center", paddingBottom: 10 },
  tabText: { fontSize: 15, color: "#9ca3af" },
  tabTextActive: { color: "#171717", fontWeight: "700" },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    height: 2,
    width: "100%",
    borderRadius: 1,
    backgroundColor: "#171717",
  },
  listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
  empty: { textAlign: "center", color: "#737373", marginTop: 32 },
});
