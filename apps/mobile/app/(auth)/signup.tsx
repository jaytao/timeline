import { supabase } from "@/lib/supabase";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  async function handleSignUp() {
    const { error } = await supabase.auth.signUp({ email, password });
    setMessage(
      error
        ? { kind: "error", text: error.message }
        : { kind: "info", text: "Account created - check your email to confirm, then sign in." },
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create an account</Text>
      <TextInput
        style={styles.input}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Button title="Create account" onPress={handleSignUp} />
      {message && (
        <Text style={message.kind === "error" ? styles.error : styles.info}>{message.text}</Text>
      )}

      <Link href="/(auth)/login" style={styles.link}>
        Already have an account? Sign in
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: 20, fontWeight: "600", marginBottom: 12 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12 },
  error: { marginTop: 12, color: "#dc2626" },
  info: { marginTop: 12, color: "#16a34a" },
  link: { marginTop: 12, color: "#737373", textDecorationLine: "underline" },
});
