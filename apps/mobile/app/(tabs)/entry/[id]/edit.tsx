import { EntryForm } from "@/components/timeline/EntryForm";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import { fetchEntryById } from "@timeline/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export default function EditEntryScreen() {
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

  return <EntryForm entry={entry} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
