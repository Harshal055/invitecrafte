import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Crown, LogOut } from "lucide-react-native";
import { useMobileStore } from "../../src/store/useMobileStore";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useMobileStore((s) => s.user);

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1)}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>

        <View style={styles.planPill}>
          <Crown size={14} color="#A6823F" />
          <Text style={styles.planText}>{user.plan} Plan Active</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => router.replace("/auth")}
      >
        <LogOut size={16} color="#B91C1C" />
        <Text style={styles.logoutText}>Switch Account / Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5", padding: 18 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#4C1D95",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#F5D08A", fontSize: 26, fontWeight: "700" },
  name: { fontFamily: "serif", fontSize: 26, fontWeight: "700", color: "#1E1B2E", marginTop: 12 },
  email: { fontSize: 13, color: "#645E78", marginTop: 2 },
  planPill: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F7EFE0",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  planText: { color: "#A6823F", fontWeight: "700", fontSize: 12 },
  logoutBtn: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  logoutText: { color: "#B91C1C", fontWeight: "700", fontSize: 14 },
});
