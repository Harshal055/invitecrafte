import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Sparkles, Wand2, Eye, Check } from "lucide-react-native";
import { DESIGN_THEMES, REVEAL_STYLES } from "../../../packages/design-engine";
import { useMobileStore } from "../../src/store/useMobileStore";
import MobileInvitationCard from "../../src/components/MobileInvitationCard";

const AI_MAGIC_CHIPS = [
  "Midnight Violet",
  "Translate to Marathi",
  "Translate to Hindi",
  "Blush Floral",
  "Curtain Reveal",
  "Royal Gold",
];

export default function MobileEditorScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { events, syncStatus, updateDesign, applyAiPrompt } = useMobileStore();
  const event = events.find((e) => e.id === id) || events[0];

  const [tab, setTab] = useState("ai");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiStatus, setAiStatus] = useState("");

  if (!event) return null;
  const { fields } = event.designData;
  const currentReveal = event.designData.revealStyle || "envelope";

  function setField(key, val) {
    updateDesign(event.id, (d) => {
      d.fields[key] = val;
      return d;
    });
  }

  async function runAiEdit(text) {
    const q = (text ?? aiPrompt).trim();
    if (!q) return;
    await applyAiPrompt(event.id, q);
    setAiStatus(`✨ Applied "${q}"`);
    setAiPrompt("");
    setTimeout(() => setAiStatus(""), 2800);
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ padding: 16, paddingBottom: 42 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topStatusRow}>
        <View style={styles.syncPill}>
          <Check size={12} color="#15803D" />
          <Text style={styles.syncBadge}>
            {syncStatus === "saving" ? "Syncing to cloud…" : "Synced live with PC"}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.previewChip}
          onPress={() => router.push(`/preview/${event.id}`)}
        >
          <Eye size={13} color="#4C1D95" />
          <Text style={styles.previewChipText}>Preview</Text>
        </TouchableOpacity>
      </View>

      <MobileInvitationCard designData={event.designData} guestName="Amit" />

      {/* Studio Control Tabs */}
      <View style={styles.tabRow}>
        {[
          { id: "ai", label: "✨ AI Magic" },
          { id: "text", label: "Text" },
          { id: "theme", label: "Theme" },
          { id: "reveal", label: "Reveal" },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "ai" && (
        <View style={styles.aiPanel}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Sparkles size={14} color="#F5D08A" />
            <Text style={styles.aiPanelKicker}>AI EDITING ASSISTANT</Text>
          </View>
          <Text style={styles.aiPanelSub}>
            Tell InviteCraft AI how to transform this design — every layer stays editable.
          </Text>

          <View style={styles.aiInputRow}>
            <TextInput
              value={aiPrompt}
              onChangeText={setAiPrompt}
              placeholder="e.g. Translate to Marathi & dark violet..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={styles.aiInput}
            />
            <TouchableOpacity style={styles.aiSendBtn} onPress={() => runAiEdit()}>
              <Wand2 size={16} color="#1E1B2E" />
            </TouchableOpacity>
          </View>

          {!!aiStatus && <Text style={styles.aiStatusText}>{aiStatus}</Text>}

          <View style={styles.aiChipsWrap}>
            {AI_MAGIC_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip}
                style={styles.magicChip}
                onPress={() => runAiEdit(chip)}
              >
                <Text style={styles.magicChipText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {tab === "text" && (
        <View style={styles.panel}>
          {[
            { key: "headline", label: "Couple / Event Headline" },
            { key: "greeting", label: "Greeting (keep {{guest_name}})" },
            { key: "subtitle", label: "Invitation Message" },
            { key: "dateLabel", label: "Event Date" },
            { key: "timeLabel", label: "Event Time" },
            { key: "venueName", label: "Venue Name" },
          ].map(({ key, label }) => (
            <View key={key} style={{ marginBottom: 12 }}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                value={fields[key]}
                onChangeText={(v) => setField(key, v)}
                style={styles.input}
              />
            </View>
          ))}
        </View>
      )}

      {tab === "theme" && (
        <View style={styles.panel}>
          {Object.values(DESIGN_THEMES).map((theme) => (
            <TouchableOpacity
              key={theme.id}
              onPress={() =>
                updateDesign(event.id, (d) => {
                  d.themeId = theme.id;
                  return d;
                })
              }
              style={[
                styles.themeRow,
                event.designData.themeId === theme.id && {
                  borderColor: "#4C1D95",
                  backgroundColor: "#FAF8F5",
                },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: theme.background }]}>
                <View style={[styles.dot, { backgroundColor: theme.accentColor }]} />
              </View>
              <Text style={{ fontWeight: "700", color: "#1E1B2E", flex: 1 }}>
                {theme.name}
              </Text>
              {event.designData.themeId === theme.id && <Check size={16} color="#4C1D95" />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {tab === "reveal" && (
        <View style={styles.panel}>
          <Text style={styles.label}>Guest Entrance Animation Style</Text>
          {REVEAL_STYLES.map((style) => (
            <TouchableOpacity
              key={style.id}
              onPress={() =>
                updateDesign(event.id, (d) => {
                  d.revealStyle = style.id;
                  return d;
                })
              }
              style={[
                styles.revealCard,
                currentReveal === style.id && {
                  borderColor: "#4C1D95",
                  backgroundColor: "#FAF8F5",
                },
              ]}
            >
              <Text style={{ fontWeight: "700", color: "#1E1B2E", fontSize: 13 }}>
                {style.name}
              </Text>
              <Text style={{ color: "#645E78", fontSize: 11, marginTop: 2 }}>
                {style.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5" },
  topStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  syncBadge: { fontSize: 11, fontWeight: "700", color: "#15803D" },
  previewChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6DFD3",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewChipText: { fontSize: 11, fontWeight: "700", color: "#4C1D95" },
  tabRow: {
    flexDirection: "row",
    backgroundColor: "#EFEAE1",
    borderRadius: 16,
    padding: 4,
    marginTop: 18,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#FFFFFF" },
  tabText: { fontSize: 11.5, fontWeight: "700", color: "#645E78" },
  tabTextActive: { color: "#4C1D95" },
  aiPanel: {
    marginTop: 14,
    backgroundColor: "#1B1035",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(198,161,91,0.45)",
  },
  aiPanelKicker: { color: "#F5D08A", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  aiPanelSub: { color: "rgba(255,255,255,0.72)", fontSize: 12, marginTop: 5, lineHeight: 18 },
  aiInputRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(245,208,138,0.3)",
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
  },
  aiInput: { flex: 1, color: "#FFFFFF", fontSize: 13, paddingVertical: 6 },
  aiSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#C6A15B",
    alignItems: "center",
    justifyContent: "center",
  },
  aiStatusText: { color: "#86EFAC", fontSize: 12, fontWeight: "700", marginTop: 10 },
  aiChipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 },
  magicChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  magicChipText: { color: "#FAF8F5", fontSize: 11, fontWeight: "600" },
  panel: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  label: { fontSize: 11, fontWeight: "700", color: "#645E78", marginBottom: 6 },
  input: {
    backgroundColor: "#FAF8F5",
    borderWidth: 1,
    borderColor: "#E6DFD3",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#1E1B2E",
  },
  themeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E6DFD3",
    marginBottom: 8,
  },
  revealCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E6DFD3",
    marginBottom: 8,
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
