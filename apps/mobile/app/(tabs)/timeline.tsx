import { EntryCard } from "@/components/timeline/EntryCard";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import { fetchEntriesPage, fetchOwnProfile } from "@timeline/shared";
import { FlashList } from "@shopify/flash-list";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Button, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TimelineScreen() {
  const { session } = useSession();
  const userId = session?.user.id;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ["entries", userId],
      queryFn: ({ pageParam }) => fetchEntriesPage(supabase, userId as string, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      enabled: Boolean(userId),
    });

  const { data: ownProfile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchOwnProfile(supabase, userId as string),
    enabled: Boolean(userId),
  });

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your timeline</Text>
        <View style={styles.headerButtons}>
          <Button title="Profile" onPress={() => router.push("/(tabs)/profile")} />
          <Button title="New entry" onPress={() => router.push("/entry/new")} />
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 32 }} />
      ) : (
        <FlashList
          data={entries}
          renderItem={({ item }) => <EntryCard entry={item} ownUsername={ownProfile?.username} />}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={<Text style={styles.empty}>No entries yet. Create your first one.</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerButtons: { flexDirection: "row", gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: "600" },
  listContent: { paddingHorizontal: 16, paddingBottom: 16 },
  empty: { textAlign: "center", color: "#737373", marginTop: 32 },
});
