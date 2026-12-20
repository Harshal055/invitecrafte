import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { useMobileStore } from "../src/store/useMobileStore";

export default function AuthScreen() {
  const router = useRouter();
  const { loginWithApi, registerWithApi } = useMobileStore();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await loginWithApi({ email, password });
      } else {
        await registerWithApi({ name, email, password });
      }
      router.replace("/(tabs)");
    } catch (err) {
      setError(err.message || "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.brandRow}>
          <Sparkles size={18} color="#0B5D4E" />
          <Text style={styles.brandText}>InviteCraft</Text>
        </View>

        <Text style={styles.heading}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </Text>
        <Text style={styles.sub}>
          Your invitations are the same on your phone and computer.
        </Text>

        {error ? <Text style={styles.errorBox}>{error}</Text> : null}

        {mode === "signup" && (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full Name"
            style={styles.input}
          />
        )}

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email Address"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          style={styles.input}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, busy && { opacity: 0.65 }]}
          disabled={busy}
          onPress={handleSubmit}
        >
          <Text style={styles.primaryBtnText}>
            {busy ? "Signing in…" : mode === "login" ? "Sign In" : "Create Free Account"}
          </Text>
        </TouchableOpacity>

        {__DEV__ && mode === "login" && (
          <TouchableOpacity
            onPress={() => {
              setEmail("priya@invitecraft.in");
              setPassword("demo1234");
            }}
            style={{ marginTop: 14, alignItems: "center" }}
          >
            <Text style={{ color: "#55645D", fontWeight: "600", fontSize: 13 }}>
              Use the demo account
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
          }}
          style={{ marginTop: 16, alignItems: "center" }}
        >
          <Text style={{ color: "#0B5D4E", fontWeight: "600", fontSize: 13 }}>
            {mode === "login"
              ? "New to InviteCraft? Create an account"
              : "Already have an account? Sign in"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F6F8F6", justifyContent: "center", padding: 20 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandText: { fontSize: 13, fontWeight: "700", color: "#0B5D4E", letterSpacing: 1 },
  heading: {
    marginTop: 10,
    fontSize: 30,
    fontWeight: "700",
    color: "#13201C",
  },
  sub: { marginTop: 4, marginBottom: 20, fontSize: 13, color: "#55645D" },
  errorBox: {
    backgroundColor: "#FFF1F2",
    color: "#BE123C",
    borderRadius: 12,
    padding: 10,
    fontSize: 12,
    marginBottom: 12,
  },
  input: {
    backgroundColor: "#F6F8F6",
    borderWidth: 1,
    borderColor: "#D9E0DB",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 14,
    color: "#13201C",
  },
  primaryBtn: {
    backgroundColor: "#0B5D4E",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
});
