import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Sparkles, Wand2, Eye, Check, Plus, Trash2 } from "lucide-react-native";
import {
  DESIGN_THEMES,
  REVEAL_STYLES,
  MUSIC_STYLES,
} from "../../../packages/design-engine";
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

const AUDIENCE_ORDER = ["all", "family", "vip"];

export default function MobileEditorScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { events, syncStatus, syncFromServer, updateDesign, applyAiPrompt } = useMobileStore();
  const event = events.find((e) => e.id === id);

  const [tab, setTab] = useState("ai");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiStatus, setAiStatus] = useState("");

  // Opened directly: load the saved version first, so edits never start from the built-in sample
  useEffect(() => {
    if (syncStatus === "idle") syncFromServer();
  }, [syncStatus, syncFromServer]);

  if (syncStatus === "idle") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F6F8F6" }}>
        <ActivityIndicator color="#0B5D4E" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#F6F8F6" }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: "#13201C" }}>Invitation not found</Text>
        <Text style={{ marginTop: 6, fontSize: 14, color: "#55645D", textAlign: "center" }}>
          It may have been deleted, or it belongs to another account.
        </Text>
      </View>
    );
  }
  const { fields } = event.designData;
  const schedule = event.designData.schedule || [];
  const currentReveal = event.designData.revealStyle || "envelope";
  const currentMusic = event.designData.musicStyle || "royal-chimes";

  function setField(key, val) {
    updateDesign(event.id, (d) => {
      d.fields[key] = val;
      return d;
    });
  }

  function updateScheduleItem(idx, key, val) {
    updateDesign(event.id, (d) => {
      d.schedule = Array.isArray(d.schedule) ? d.schedule : [];
      d.schedule[idx] = { ...d.schedule[idx], [key]: val };
      return d;
    });
  }

  function cycleScheduleAudience(idx) {
    const curr = schedule[idx]?.audience || "all";
    const next = AUDIENCE_ORDER[(AUDIENCE_ORDER.indexOf(curr) + 1) % AUDIENCE_ORDER.length];
    updateScheduleItem(idx, "audience", next);
  }

  function addScheduleItem() {
    updateDesign(event.id, (d) => {
      d.schedule = Array.isArray(d.schedule) ? d.schedule : [];
      d.schedule.push({
        name: "Haldi Ceremony",
        time: "14 Feb · 11:00 AM",
        location: "Garden Lawn",
        audience: "family",
      });
      return d;
    });
  }

  function removeScheduleItem(idx) {
    updateDesign(event.id, (d) => {
      d.schedule = (d.schedule || []).filter((_, i) => i !== idx);
      return d;
    });
  }

  async function runAiEdit(text) {
    const q = (text ?? aiPrompt).trim();
    if (!q) return;
    await applyAiPrompt(event.id, q);
    setAiStatus(`Applied "${q}"`);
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
          <Check size={12} color={syncStatus === "offline" ? "#B45309" : "#15803D"} />
          <Text style={styles.syncBadge}>
            {syncStatus === "saving"
              ? "Saving…"
              : syncStatus === "offline"
                ? "Offline. Changes not saved yet"
                : "All changes saved"}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.previewChip}
          onPress={() => router.push(`/preview/${event.id}`)}
        >
          <Eye size={13} color="#0B5D4E" />
          <Text style={styles.previewChipText}>Preview</Text>
        </TouchableOpacity>
      </View>

      <MobileInvitationCard designData={event.designData} guestName="Amit" />

      {/* Studio Control Tabs */}
      <View style={styles.tabRow}>
        {[
          { id: "ai", label: "AI" },
          { id: "text", label: "Text" },
          { id: "schedule", label: "Schedule" },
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
            <Sparkles size={14} color="#FFD27A" />
            <Text style={styles.aiPanelKicker}>AI editor</Text>
          </View>
          <Text style={styles.aiPanelSub}>
            Say what to change. You can still edit everything by hand.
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
              <Wand2 size={16} color="#13201C" />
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
            { key: "eyebrow", label: "Line Above the Names" },
            { key: "headline", label: "Couple / Event Headline" },
            { key: "greeting", label: "Greeting (keep {{guest_name}})" },
            { key: "subtitle", label: "Invitation Message" },
            { key: "dateLabel", label: "Event Date" },
            { key: "timeLabel", label: "Event Time" },
            { key: "venueName", label: "Venue Name" },
            { key: "venueAddress", label: "Venue Address" },
            { key: "footerNote", label: "Note at the Bottom" },
            { key: "hostContact", label: "Host Phone Number" },
          ].map(({ key, label }) => (
            <View key={key} style={{ marginBottom: 12 }}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                value={fields[key] || ""}
                onChangeText={(v) => setField(key, v)}
                style={styles.input}
              />
            </View>
          ))}
        </View>
      )}

      {tab === "schedule" && (
        <View style={styles.panel}>
          <View style={styles.schedHeader}>
            <Text style={styles.label}>Sub-Events & Privacy ({schedule.length})</Text>
            <TouchableOpacity style={styles.addSchedBtn} onPress={addScheduleItem}>
              <Plus size={13} color="#0B5D4E" />
              <Text style={styles.addSchedText}>Add Event</Text>
            </TouchableOpacity>
          </View>

          {schedule.map((item, idx) => (
            <View key={idx} style={styles.schedCard}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TextInput
                  value={item.name}
                  onChangeText={(v) => updateScheduleItem(idx, "name", v)}
                  placeholder="Event name"
                  style={[styles.input, { flex: 1, marginBottom: 8 }]}
                />
                <TouchableOpacity onPress={() => removeScheduleItem(idx)}>
                  <Trash2 size={15} color="#B91C1C" />
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  value={item.time}
                  onChangeText={(v) => updateScheduleItem(idx, "time", v)}
                  placeholder="Time"
                  style={[styles.input, { flex: 1 }]}
                />
                <TextInput
                  value={item.location}
                  onChangeText={(v) => updateScheduleItem(idx, "location", v)}
                  placeholder="Location"
                  style={[styles.input, { flex: 1 }]}
                />
              </View>
              <TouchableOpacity
                style={styles.audBadge}
                onPress={() => cycleScheduleAudience(idx)}
              >
                <Text style={styles.audBadgeText}>
                  Visible to: {(item.audience || "all").toUpperCase()} (tap to switch)
                </Text>
              </TouchableOpacity>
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
                  borderColor: "#0B5D4E",
                  backgroundColor: "#F6F8F6",
                },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: theme.background }]}>
                <View style={[styles.dot, { backgroundColor: theme.accentColor }]} />
              </View>
              <Text style={{ fontWeight: "700", color: "#13201C", flex: 1 }}>
                {theme.name}
              </Text>
              {event.designData.themeId === theme.id && <Check size={16} color="#0B5D4E" />}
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
                  borderColor: "#0B5D4E",
                  backgroundColor: "#F6F8F6",
                },
              ]}
            >
              <Text style={{ fontWeight: "700", color: "#13201C", fontSize: 13 }}>
                {style.name}
              </Text>
              <Text style={{ color: "#55645D", fontSize: 11, marginTop: 2 }}>
                {style.description}
              </Text>
            </TouchableOpacity>
          ))}

          <Text style={[styles.label, { marginTop: 14 }]}>Ambient Reveal Music</Text>
          <View style={styles.musicGrid}>
            {MUSIC_STYLES.map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() =>
                  updateDesign(event.id, (d) => {
                    d.musicStyle = m.id;
                    return d;
                  })
                }
                style={[
                  styles.musicBtn,
                  currentMusic === m.id && {
                    borderColor: "#0B5D4E",
                    backgroundColor: "#F6F8F6",
                  },
                ]}
              >
                <Text style={{ fontWeight: "700", color: "#13201C", fontSize: 12 }}>
                  {m.name}
                </Text>
                <Text style={{ color: "#55645D", fontSize: 10, marginTop: 2 }}>
                  {m.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F6F8F6" },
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
    borderColor: "#D9E0DB",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewChipText: { fontSize: 11, fontWeight: "700", color: "#0B5D4E" },
  tabRow: {
    flexDirection: "row",
    backgroundColor: "#EBEFEC",
    borderRadius: 16,
    padding: 4,
    marginTop: 18,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#FFFFFF" },
  tabText: { fontSize: 11, fontWeight: "700", color: "#55645D" },
  tabTextActive: { color: "#0B5D4E" },
  aiPanel: {
    marginTop: 14,
    backgroundColor: "#0B2721",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(242,164,31,0.45)",
  },
  aiPanelKicker: { color: "#FFD27A", fontSize: 12, fontWeight: "800" },
  aiPanelSub: { color: "rgba(255,255,255,0.72)", fontSize: 12, marginTop: 5, lineHeight: 18 },
  aiInputRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,210,122,0.3)",
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
  },
  aiInput: { flex: 1, color: "#FFFFFF", fontSize: 13, paddingVertical: 6 },
  aiSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#F2A41F",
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
  magicChipText: { color: "#F6F8F6", fontSize: 11, fontWeight: "600" },
  panel: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  label: { fontSize: 11, fontWeight: "700", color: "#55645D", marginBottom: 6 },
  input: {
    backgroundColor: "#F6F8F6",
    borderWidth: 1,
    borderColor: "#D9E0DB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#13201C",
  },
  schedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  addSchedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E0EEE9",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addSchedText: { fontSize: 11, fontWeight: "700", color: "#0B5D4E" },
  schedCard: {
    backgroundColor: "#F6F8F6",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    marginBottom: 10,
  },
  audBadge: {
    marginTop: 8,
    backgroundColor: "#FDF1DA",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  audBadgeText: { fontSize: 10, fontWeight: "800", color: "#875000" },
  themeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#D9E0DB",
    marginBottom: 8,
  },
  revealCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#D9E0DB",
    marginBottom: 8,
  },
  musicGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  musicBtn: {
    width: "48%",
    padding: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#D9E0DB",
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
