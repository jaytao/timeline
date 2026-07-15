import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import { fetchOwnProfile, updateProfile, type Profile } from "@timeline/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  Button,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

function ProfileEditor({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [savedProfile, setSavedProfile] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const webUrl = process.env.EXPO_PUBLIC_WEB_URL;
  const shareUrl = savedProfile.is_public && webUrl ? `${webUrl}/u/${savedProfile.username}` : null;

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);

    try {
      const updated = await updateProfile(supabase, profile.id, {
        username,
        display_name: displayName || null,
        bio: bio || null,
        is_public: isPublic,
      });
      setSavedProfile(updated);
      queryClient.setQueryData(["profile", profile.id], updated);
    } catch (submitError: unknown) {
      const code = (submitError as { code?: string })?.code;
      if (code === "23505") {
        setError("That username is taken.");
      } else {
        setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your profile</Text>

      <Text style={styles.label}>Username</Text>
      <TextInput style={styles.input} value={username} onChangeText={setUsername} autoCapitalize="none" />

      <Text style={styles.label}>Display name</Text>
      <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} />

      <Text style={styles.label}>Bio</Text>
      <TextInput
        style={[styles.input, styles.textarea]}
        value={bio}
        onChangeText={setBio}
        multiline
      />

      <View style={styles.switchRow}>
        <Text>Make my profile public</Text>
        <Switch value={isPublic} onValueChange={setIsPublic} />
      </View>

      {shareUrl && (
        <View style={styles.shareRow}>
          <Text style={styles.shareUrl} numberOfLines={1}>
            {shareUrl}
          </Text>
          <Button title="Share" onPress={() => Share.share({ message: shareUrl })} />
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <Button title={submitting ? "Saving..." : "Save changes"} onPress={handleSubmit} disabled={submitting} />
    </View>
  );
}

export default function ProfileScreen() {
  const { session } = useSession();
  const userId = session?.user.id;

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchOwnProfile(supabase, userId as string),
    enabled: Boolean(userId),
  });

  if (isLoading || !profile) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return <ProfileEditor profile={profile} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  title: { fontSize: 20, fontWeight: "600", color: "#171717" },
  label: { fontSize: 13, color: "#737373" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff",
    color: "#171717",
  },
  textarea: { minHeight: 80, textAlignVertical: "top" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  shareRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  shareUrl: { flex: 1, color: "#404040", fontSize: 13 },
  error: { color: "#dc2626" },
});
