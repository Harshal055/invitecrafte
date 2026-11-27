import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Sparkles } from "lucide-react-native";

export default function AuthScreen() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("priya@invitecraft.in");
  const [password, setPassword] = useState("demo1234");
  const [name, setName] = useState("Priya Deshmukh");

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.brandRow}>
          <Sparkles size={18} color="#4C1D95" />
          <Text style={styles.brandText}>InviteCraft</Text>
        </View>

        <Text style={styles.heading}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </Text>
        <Text style={styles.sub}>
          Your designs sync automatically between Mobile and PC.
        </Text>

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
          style={styles.primaryBtn}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={styles.primaryBtnText}>
            {mode === "login" ? "Sign In" : "Create Free Account"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMode(mode === "login" ? "signup" : "login")}
          style={{ marginTop: 16, alignItems: "center" }}
        >
          <Text style={{ color: "#4C1D95", fontWeight: "600", fontSize: 13 }}>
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
  container: { flex: 1, backgroundColor: "#FAF8F5", justifyContent: "center", padding: 20 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandText: { fontSize: 13, fontWeight: "700", color: "#4C1D95", letterSpacing: 1 },
  heading: {
    marginTop: 10,
    fontFamily: "serif",
    fontSize: 30,
    fontWeight: "700",
    color: "#1E1B2E",
  },
  sub: { marginTop: 4, marginBottom: 20, fontSize: 13, color: "#645E78" },
  input: {
    backgroundColor: "#FAF8F5",
    borderWidth: 1,
    borderColor: "#E6DFD3",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 14,
    color: "#1E1B2E",
  },
  primaryBtn: {
    backgroundColor: "#4C1D95",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
});
