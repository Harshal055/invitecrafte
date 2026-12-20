import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Sparkles, ArrowRight, Wand2, ShieldCheck, Share2 } from "lucide-react-native";
import MobileInvitationCard from "../src/components/MobileInvitationCard";
import { useMobileStore } from "../src/store/useMobileStore";

const DEMO_GUESTS = ["Amit", "Sneha", "Rohit", "Anjali"];

export default function WelcomeScreen() {
  const router = useRouter();
  const templates = useMobileStore((s) => s.templates);
  const [selectedTpl, setSelectedTpl] = useState(0);
  const [guestName, setGuestName] = useState("Amit");

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Top Dark AI Studio Hero Banner */}
        <View style={styles.heroBanner}>
          <View style={styles.glowOrbA} />
          <View style={styles.glowOrbB} />

          <View style={styles.aiPill}>
            <Sparkles size={13} color="#FFD27A" />
            <Text style={styles.aiPillText}>InviteCraft</Text>
          </View>

          <Text style={styles.heroTitle}>
            One celebration. An invitation for{" "}
            <Text style={{ color: "#FFD27A" }}>every guest by name.</Text>
          </Text>

          <Text style={styles.heroSub}>
            Design your card, send each guest their own link on WhatsApp, and see who is coming.
          </Text>

          {/* Interactive Live Guest Personalization Chips */}
          <View style={styles.liveRow}>
            <Text style={styles.liveLabel}>See it as</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {DEMO_GUESTS.map((name) => (
                <TouchableOpacity
                  key={name}
                  onPress={() => setGuestName(name)}
                  style={[
                    styles.guestChip,
                    guestName === name && styles.guestChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.guestChipText,
                      guestName === name && styles.guestChipTextActive,
                    ]}
                  >
                    Dear {name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        {/* Elevated Interactive Invitation Preview */}
        <View style={{ marginTop: -24, paddingHorizontal: 4 }}>
          <MobileInvitationCard
            designData={templates[selectedTpl]?.designData}
            guestName={guestName}
          />
        </View>

        {/* Quick AI Style Switcher */}
        <View style={styles.styleSwitcher}>
          <Text style={styles.switchLabel}>Try another design</Text>
          <View style={styles.styleDotsRow}>
            {templates.slice(0, 4).map((tpl, idx) => (
              <TouchableOpacity
                key={tpl.id}
                onPress={() => setSelectedTpl(idx)}
                style={[
                  styles.stylePill,
                  selectedTpl === idx && styles.stylePillActive,
                ]}
              >
                <Text
                  style={[
                    styles.stylePillText,
                    selectedTpl === idx && styles.stylePillTextActive,
                  ]}
                >
                  {tpl.category[0].toUpperCase() + tpl.category.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featureStrip}>
          <View style={styles.featureItem}>
            <Wand2 size={16} color="#0B5D4E" />
            <Text style={styles.featureText}>Design</Text>
          </View>
          <View style={styles.featureItem}>
            <Share2 size={16} color="#0B5D4E" />
            <Text style={styles.featureText}>Share</Text>
          </View>
          <View style={styles.featureItem}>
            <ShieldCheck size={16} color="#0B5D4E" />
            <Text style={styles.featureText}>Check in</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push("/(tabs)")}
          activeOpacity={0.88}
        >
          <Sparkles size={17} color="#FFD27A" />
          <Text style={styles.primaryBtnText}>Open my events</Text>
          <ArrowRight size={17} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => router.push("/auth")}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryBtnText}>Sign in or create an account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F8F6" },
  container: { padding: 16, paddingBottom: 38 },
  heroBanner: {
    backgroundColor: "#0B2721",
    borderRadius: 28,
    padding: 22,
    paddingBottom: 42,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(242,164,31,0.35)",
  },
  glowOrbA: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(18,128,107,0.35)",
  },
  glowOrbB: {
    position: "absolute",
    bottom: -30,
    left: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(242,164,31,0.22)",
  },
  aiPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,210,122,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  aiPillText: { color: "#FFD27A", fontSize: 12, fontWeight: "800" },
  heroTitle: {
    marginTop: 16,
    fontSize: 34,
    fontWeight: "700",
    color: "#F6F8F6",
    lineHeight: 40,
  },
  heroSub: {
    marginTop: 10,
    fontSize: 13,
    color: "rgba(255,255,255,0.78)",
    lineHeight: 20,
  },
  liveRow: { marginTop: 16, gap: 8 },
  liveLabel: { fontSize: 12, fontWeight: "700", color: "rgba(255,210,122,0.85)" },
  guestChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  guestChipActive: { backgroundColor: "#F2A41F", borderColor: "#FFD27A" },
  guestChipText: { color: "#F6F8F6", fontSize: 11, fontWeight: "700" },
  guestChipTextActive: { color: "#13201C" },
  styleSwitcher: { marginTop: 18, alignItems: "center" },
  switchLabel: { fontSize: 11, fontWeight: "700", color: "#55645D", marginBottom: 8 },
  styleDotsRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  stylePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  stylePillActive: { backgroundColor: "#0B5D4E", borderColor: "#0B5D4E" },
  stylePillText: { fontSize: 12, fontWeight: "800", color: "#55645D" },
  stylePillTextActive: { color: "#FFFFFF" },
  featureStrip: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  featureItem: { flex: 1, alignItems: "center", gap: 4 },
  featureText: { fontSize: 10.5, fontWeight: "700", color: "#13201C" },
  primaryBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#0B5D4E",
    paddingVertical: 16,
    borderRadius: 18,
    shadowColor: "#0B5D4E",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  secondaryBtn: {
    marginTop: 10,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    backgroundColor: "#FFFFFF",
  },
  secondaryBtnText: { color: "#13201C", fontWeight: "700", fontSize: 13.5 },
});
