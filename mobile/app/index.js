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
            <Sparkles size={13} color="#F5D08A" />
            <Text style={styles.aiPillText}>INVITECRAFT AI STUDIO</Text>
          </View>

          <Text style={styles.heroTitle}>
            Design with AI.{"\n"}Invite every guest{" "}
            <Text style={{ color: "#F5D08A", fontStyle: "italic" }}>personally.</Text>
          </Text>

          <Text style={styles.heroSub}>
            Generate luxury digital invitations from a prompt, send private WhatsApp links with animated reveals, and scan VIP QR passes at the gate.
          </Text>

          {/* Interactive Live Guest Personalization Chips */}
          <View style={styles.liveRow}>
            <Text style={styles.liveLabel}>LIVE PREVIEW FOR:</Text>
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
          <Text style={styles.switchLabel}>Tap an AI Style Preset:</Text>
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
                  {tpl.category.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featureStrip}>
          <View style={styles.featureItem}>
            <Wand2 size={16} color="#4C1D95" />
            <Text style={styles.featureText}>AI Prompt Studio</Text>
          </View>
          <View style={styles.featureItem}>
            <Share2 size={16} color="#4C1D95" />
            <Text style={styles.featureText}>Animated Links</Text>
          </View>
          <View style={styles.featureItem}>
            <ShieldCheck size={16} color="#4C1D95" />
            <Text style={styles.featureText}>Private & QR Pass</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push("/(tabs)")}
          activeOpacity={0.88}
        >
          <Sparkles size={17} color="#F5D08A" />
          <Text style={styles.primaryBtnText}>Launch AI Creator Studio</Text>
          <ArrowRight size={17} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => router.push("/auth")}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryBtnText}>Sign In or Create Free Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FAF8F5" },
  container: { padding: 16, paddingBottom: 38 },
  heroBanner: {
    backgroundColor: "#1B1035",
    borderRadius: 28,
    padding: 22,
    paddingBottom: 42,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(198,161,91,0.35)",
  },
  glowOrbA: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(124,58,237,0.35)",
  },
  glowOrbB: {
    position: "absolute",
    bottom: -30,
    left: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(198,161,91,0.22)",
  },
  aiPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(245,208,138,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  aiPillText: { color: "#F5D08A", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  heroTitle: {
    marginTop: 16,
    fontFamily: "serif",
    fontSize: 34,
    fontWeight: "700",
    color: "#FAF8F5",
    lineHeight: 40,
  },
  heroSub: {
    marginTop: 10,
    fontSize: 13,
    color: "rgba(250,248,245,0.78)",
    lineHeight: 20,
  },
  liveRow: { marginTop: 16, gap: 8 },
  liveLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 1.4, color: "rgba(245,208,138,0.85)" },
  guestChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  guestChipActive: { backgroundColor: "#C6A15B", borderColor: "#F5D08A" },
  guestChipText: { color: "#FAF8F5", fontSize: 11, fontWeight: "700" },
  guestChipTextActive: { color: "#1E1B2E" },
  styleSwitcher: { marginTop: 18, alignItems: "center" },
  switchLabel: { fontSize: 11, fontWeight: "700", color: "#645E78", marginBottom: 8 },
  styleDotsRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  stylePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  stylePillActive: { backgroundColor: "#4C1D95", borderColor: "#4C1D95" },
  stylePillText: { fontSize: 10, fontWeight: "800", color: "#645E78", letterSpacing: 0.8 },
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
    borderColor: "#E6DFD3",
  },
  featureItem: { flex: 1, alignItems: "center", gap: 4 },
  featureText: { fontSize: 10.5, fontWeight: "700", color: "#1E1B2E" },
  primaryBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#4C1D95",
    paddingVertical: 16,
    borderRadius: 18,
    shadowColor: "#4C1D95",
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
    borderColor: "#E6DFD3",
    backgroundColor: "#FFFFFF",
  },
  secondaryBtnText: { color: "#1E1B2E", fontWeight: "700", fontSize: 13.5 },
});
