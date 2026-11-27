import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Sparkles,
  Wand2,
  Edit3,
  Eye,
  RefreshCw,
  Users,
  CheckCircle2,
  Layers,
} from "lucide-react-native";
import { useMobileStore } from "../../src/store/useMobileStore";
import MobileInvitationCard from "../../src/components/MobileInvitationCard";

const QUICK_AI_PROMPTS = [
  "Royal Marathi Wedding",
  "Midnight Sangeet",
  "Blush Floral Engagement",
  "Emerald Heritage",
];

export default function HomeDashboard() {
  const router = useRouter();
  const { user, events, guests, syncStatus, syncFromServer, createFromTemplate } =
    useMobileStore();
  const [aiPrompt, setAiPrompt] = useState("");
  const [generating, setGenerating] = useState(false);

  const accepted = guests.filter((g) => g.rsvp?.status === "accepted").length;

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  async function handleQuickAiCreate(customText) {
    const query = (customText ?? aiPrompt).trim();
    if (!query || generating) return;
    setGenerating(true);
    try {
      const base = query.toLowerCase().includes("engagement")
        ? "tpl-blush-engagement"
        : query.toLowerCase().includes("birthday")
        ? "tpl-golden-birthday"
        : "tpl-royal-wedding";
      const evt = await createFromTemplate(base, query);
      setAiPrompt("");
      router.push(`/editor/${evt.id}`);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ padding: 16, paddingBottom: 38 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Greeting + Live Sync Badge */}
      <View style={styles.headerRow}>
        <View>
          <View style={styles.syncPill}>
            <View
              style={[
                styles.syncDot,
                { backgroundColor: syncStatus === "synced" ? "#16A34A" : "#C6A15B" },
              ]}
            />
            <Text style={styles.kicker}>
              {syncStatus === "synced" ? "SYNCED LIVE WITH PC" : "INVITECRAFT STUDIO"}
            </Text>
          </View>
          <Text style={styles.title}>Hello, {user.name.split(" ")[0]}</Text>
        </View>
        <TouchableOpacity style={styles.syncBtn} onPress={syncFromServer} activeOpacity={0.8}>
          <RefreshCw size={14} color="#4C1D95" />
          <Text style={styles.syncText}>Sync</Text>
        </TouchableOpacity>
      </View>

      {/* Flagship AI Prompt Composer Card */}
      <View style={styles.aiHero}>
        <View style={styles.aiGlowOrb} />
        <View style={styles.aiBadgeRow}>
          <Sparkles size={13} color="#F5D08A" />
          <Text style={styles.aiBadgeText}>AI INVITATION CREATOR</Text>
        </View>
        <Text style={styles.aiHeadline}>What are we celebrating?</Text>
        <Text style={styles.aiDesc}>
          Type a theme, language, or mood — InviteCraft AI builds an editable invitation in seconds.
        </Text>

        <View style={styles.promptBox}>
          <TextInput
            value={aiPrompt}
            onChangeText={setAiPrompt}
            placeholder="e.g. Royal Marathi wedding in midnight gold..."
            placeholderTextColor="rgba(255,255,255,0.52)"
            style={styles.promptInput}
          />
          <TouchableOpacity
            style={styles.generateBtn}
            onPress={() => handleQuickAiCreate()}
            disabled={generating}
            activeOpacity={0.85}
          >
            {generating ? (
              <ActivityIndicator size="small" color="#1E1B2E" />
            ) : (
              <Wand2 size={16} color="#1E1B2E" />
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, marginTop: 12 }}
        >
          {QUICK_AI_PROMPTS.map((chip) => (
            <TouchableOpacity
              key={chip}
              style={styles.aiChip}
              onPress={() => handleQuickAiCreate(chip)}
              activeOpacity={0.8}
            >
              <Sparkles size={10} color="#F5D08A" />
              <Text style={styles.aiChipText}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Polished KPI Row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Layers size={15} color="#4C1D95" />
          <Text style={styles.statValue}>{events.length}</Text>
          <Text style={styles.statLabel}>Invites</Text>
        </View>
        <View style={styles.statBox}>
          <Users size={15} color="#A6823F" />
          <Text style={styles.statValue}>{guests.length}</Text>
          <Text style={styles.statLabel}>Guests</Text>
        </View>
        <View style={styles.statBox}>
          <CheckCircle2 size={15} color="#15803D" />
          <Text style={[styles.statValue, { color: "#15803D" }]}>{accepted}</Text>
          <Text style={styles.statLabel}>Accepted</Text>
        </View>
      </View>

      {/* Invitations List */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Invitations</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)/templates")}>
          <Text style={styles.seeAll}>Explore AI Templates →</Text>
        </TouchableOpacity>
      </View>

      {events.map((evt) => {
        const evtGuests = guests.filter((g) => g.eventId === evt.id);
        return (
          <View key={evt.id} style={styles.eventCard}>
            <MobileInvitationCard designData={evt.designData} guestName="Amit" compact />
            <View style={styles.eventHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>{evt.title}</Text>
                <Text style={styles.eventMeta}>
                  {evt.designData.fields.dateLabel} · {evt.designData.fields.venueName}
                </Text>
              </View>
              <View style={styles.modeTag}>
                <Text style={styles.modeTagText}>
                  {(evt.accessMode || "private").toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.miniMetaStrip}>
              <Text style={styles.miniMetaText}>{evtGuests.length} guests</Text>
              <Text style={styles.miniMetaDot}>•</Text>
              <Text style={styles.miniMetaText}>
                Reveal: {(evt.designData.revealStyle || "envelope").toUpperCase()}
              </Text>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => router.push(`/editor/${evt.id}`)}
                activeOpacity={0.85}
              >
                <Edit3 size={14} color="#FFFFFF" />
                <Text style={styles.editBtnText}>Edit with AI</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.previewBtn}
                onPress={() => router.push(`/preview/${evt.id}`)}
                activeOpacity={0.85}
              >
                <Eye size={14} color="#4C1D95" />
                <Text style={styles.previewBtnText}>Preview</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  syncPill: { flexDirection: "row", alignItems: "center", gap: 6 },
  syncDot: { width: 7, height: 7, borderRadius: 4 },
  kicker: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5, color: "#A6823F" },
  title: { fontFamily: "serif", fontSize: 32, fontWeight: "700", color: "#1E1B2E", marginTop: 2 },
  syncBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6DFD3",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
  },
  syncText: { fontSize: 12, fontWeight: "700", color: "#4C1D95" },
  aiHero: {
    marginTop: 16,
    backgroundColor: "#1B1035",
    borderRadius: 26,
    padding: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(198,161,91,0.45)",
    shadowColor: "#1B1035",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  aiGlowOrb: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(124,58,237,0.38)",
  },
  aiBadgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  aiBadgeText: { color: "#F5D08A", fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  aiHeadline: {
    marginTop: 8,
    fontFamily: "serif",
    fontSize: 26,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  aiDesc: {
    marginTop: 4,
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    lineHeight: 18,
  },
  promptBox: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.11)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(245,208,138,0.35)",
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
  },
  promptInput: { flex: 1, color: "#FFFFFF", fontSize: 13, paddingVertical: 6 },
  generateBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#C6A15B",
    alignItems: "center",
    justifyContent: "center",
  },
  aiChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  aiChipText: { color: "#FAF8F5", fontSize: 11, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  statBox: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  statValue: {
    fontFamily: "serif",
    fontSize: 26,
    fontWeight: "700",
    color: "#1E1B2E",
    marginTop: 4,
  },
  statLabel: { fontSize: 11, color: "#645E78", fontWeight: "600" },
  sectionHeader: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#1E1B2E" },
  seeAll: { fontSize: 12, fontWeight: "700", color: "#4C1D95" },
  eventCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E6DFD3",
    shadowColor: "#1E1B2E",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  eventHeaderRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  eventTitle: { fontFamily: "serif", fontSize: 22, fontWeight: "700", color: "#1E1B2E" },
  eventMeta: { fontSize: 12, color: "#645E78", marginTop: 2 },
  modeTag: {
    backgroundColor: "#F7EFE0",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  modeTagText: { fontSize: 9.5, fontWeight: "800", color: "#A6823F", letterSpacing: 0.8 },
  miniMetaStrip: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  miniMetaText: { fontSize: 11, fontWeight: "600", color: "#645E78" },
  miniMetaDot: { color: "#C6A15B" },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4C1D95",
    paddingVertical: 12,
    borderRadius: 14,
  },
  editBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  previewBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#F7EFE0",
    paddingVertical: 12,
    borderRadius: 14,
  },
  previewBtnText: { color: "#4C1D95", fontWeight: "700", fontSize: 13 },
});
