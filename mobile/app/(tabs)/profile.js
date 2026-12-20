import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Crown, LogOut, Check } from "lucide-react-native";
import { SUBSCRIPTION_PLANS } from "../../../packages/shared-types";
import { useMobileStore } from "../../src/store/useMobileStore";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, upgradePlan, logout } = useMobileStore();
  const [busyPlan, setBusyPlan] = useState(null);
  const [notice, setNotice] = useState("");

  const currentPlan = String(user.plan || "free").toLowerCase();

  async function handleUpgrade(planId) {
    setBusyPlan(planId);
    setNotice("");
    try {
      const res = await upgradePlan(planId);
      setNotice(res.message || "Plan upgraded!");
    } catch (err) {
      setNotice(err.message || "Upgrade failed");
    } finally {
      setBusyPlan(null);
    }
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 18, paddingBottom: 36 }}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1)}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>

        <View style={styles.planPill}>
          <Crown size={14} color="#875000" />
          <Text style={styles.planText}>{currentPlan[0].toUpperCase() + currentPlan.slice(1)} plan</Text>
        </View>
      </View>

      {!!notice && <Text style={styles.notice}>{notice}</Text>}

      <Text style={styles.sectionTitle}>Plans</Text>
      {SUBSCRIPTION_PLANS.filter((p) => p.priceInr > 0).map((plan) => {
        const active = currentPlan === plan.id;
        return (
          <View key={plan.id} style={styles.planCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>
                {plan.name} · ₹{plan.priceInr}
              </Text>
              <Text style={styles.planDesc}>{plan.features[0]}</Text>
            </View>
            <TouchableOpacity
              disabled={active || busyPlan === plan.id}
              onPress={() => handleUpgrade(plan.id)}
              style={[styles.upgradeBtn, active && styles.upgradeBtnActive]}
            >
              {active ? (
                <Check size={14} color="#15803D" />
              ) : (
                <Text style={styles.upgradeBtnText}>
                  {busyPlan === plan.id ? "..." : `₹${plan.priceInr}`}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        );
      })}

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => {
          logout();
          router.replace("/auth");
        }}
      >
        <LogOut size={16} color="#B91C1C" />
        <Text style={styles.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F6F8F6" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#0B5D4E",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFD27A", fontSize: 26, fontWeight: "700" },
  name: { fontSize: 26, fontWeight: "700", color: "#13201C", marginTop: 12 },
  email: { fontSize: 13, color: "#55645D", marginTop: 2 },
  planPill: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FDF1DA",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  planText: { color: "#875000", fontWeight: "800", fontSize: 11 },
  notice: {
    marginTop: 12,
    backgroundColor: "#ECFDF5",
    color: "#15803D",
    padding: 10,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 14,
    fontWeight: "800",
    color: "#13201C",
  },
  planCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  planName: { fontWeight: "700", fontSize: 14, color: "#13201C" },
  planDesc: { fontSize: 11, color: "#55645D", marginTop: 2 },
  upgradeBtn: {
    backgroundColor: "#0B5D4E",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  upgradeBtnActive: { backgroundColor: "#ECFDF5" },
  upgradeBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  logoutBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  logoutText: { color: "#B91C1C", fontWeight: "700", fontSize: 14 },
});
