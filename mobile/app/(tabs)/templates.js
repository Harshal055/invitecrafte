import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { Sparkles, Wand2, Crown } from "lucide-react-native";
import { EVENT_CATEGORIES } from "../../../packages/shared-types";
import { useMobileStore } from "../../src/store/useMobileStore";
import MobileInvitationCard from "../../src/components/MobileInvitationCard";

const AI_PRESETS = [
  "Royal Marathi Wedding in Cream & Gold",
  "Midnight Violet Starlight Sangeet",
  "Blush Rose Ring Ceremony",
  "Minimalist Modern Birthday Soirée",
];

export default function TemplatesScreen() {
  const router = useRouter();
  const { templates, createFromTemplate } = useMobileStore();
  const [category, setCategory] = useState("all");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);

  const filtered =
    category === "all" ? templates : templates.filter((t) => t.category === category);

  async function handleAiCreate(customPrompt) {
    const query = (customPrompt ?? prompt).trim();
    if (!query || generating) return;
    setGenerating(true);
    try {
      const base = query.toLowerCase().includes("birthday")
        ? "tpl-golden-birthday"
        : query.toLowerCase().includes("engagement") || query.toLowerCase().includes("ring")
        ? "tpl-blush-engagement"
        : "tpl-royal-wedding";
      const evt = await createFromTemplate(base, query);
      setPrompt("");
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
      {/* Flagship AI Generator Card */}
      <View style={styles.aiCard}>
        <View style={styles.glowOrb} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Sparkles size={15} color="#F5D08A" />
          <Text style={styles.aiKicker}>INVITECRAFT AI GENERATOR</Text>
        </View>
        <Text style={styles.aiTitle}>Describe your dream invitation</Text>
        <Text style={styles.aiSub}>
          AI selects the theme, serif pairing, wording, and animated reveal — 100% editable afterwards.
        </Text>

        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          placeholder="e.g. Royal Hindi wedding in emerald gold with curtain reveal..."
          placeholderTextColor="rgba(255,255,255,0.55)"
          multiline
          style={styles.aiInput}
        />

        <TouchableOpacity
          style={styles.aiBtn}
          onPress={() => handleAiCreate()}
          disabled={generating}
          activeOpacity={0.85}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#1E1B2E" />
          ) : (
            <Wand2 size={16} color="#1E1B2E" />
          )}
          <Text style={styles.aiBtnText}>
            {generating ? "AI Crafting Design…" : "Generate with AI"}
          </Text>
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, marginTop: 12 }}
        >
          {AI_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset}
              style={styles.presetChip}
              onPress={() => handleAiCreate(preset)}
            >
              <Text style={styles.presetText}>✨ {preset}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginVertical: 18 }}
        contentContainerStyle={{ gap: 8 }}
      >
        {EVENT_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setCategory(cat.id)}
            style={[
              styles.chip,
              category === cat.id && { backgroundColor: "#4C1D95", borderColor: "#4C1D95" },
            ]}
          >
            <Text style={[styles.chipText, category === cat.id && { color: "#FFFFFF" }]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filtered.map((tpl) => (
        <View key={tpl.id} style={styles.tplCard}>
          <MobileInvitationCard designData={tpl.designData} guestName="Amit" compact />
          <View style={styles.tplHeader}>
            <Text style={styles.tplTitle}>{tpl.title}</Text>
            {tpl.tier === "premium" && (
              <View style={styles.proPill}>
                <Crown size={11} color="#F5D08A" />
                <Text style={styles.proText}>PRO</Text>
              </View>
            )}
          </View>
          <Text style={styles.tplDesc}>{tpl.description}</Text>
          <TouchableOpacity
            style={styles.useBtn}
            onPress={async () => {
              const evt = await createFromTemplate(tpl.id);
              router.push(`/editor/${evt.id}`);
            }}
            activeOpacity={0.85}
          >
            <Sparkles size={14} color="#4C1D95" />
            <Text style={styles.useBtnText}>Customize in AI Studio</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5" },
  aiCard: {
    backgroundColor: "#1B1035",
    borderRadius: 26,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(198,161,91,0.45)",
  },
  glowOrb: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(124,58,237,0.35)",
  },
  aiKicker: { color: "#F5D08A", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  aiTitle: {
    fontFamily: "serif",
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 6,
  },
  aiSub: {
    marginTop: 4,
    fontSize: 12,
    color: "rgba(255,255,255,0.72)",
    lineHeight: 18,
  },
  aiInput: {
    marginTop: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(245,208,138,0.32)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#FFFFFF",
    fontSize: 13,
    minHeight: 62,
    textAlignVertical: "top",
  },
  aiBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#C6A15B",
    borderRadius: 14,
    paddingVertical: 13,
  },
  aiBtnText: { color: "#1E1B2E", fontWeight: "800", fontSize: 14 },
  presetChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  presetText: { color: "#FAF8F5", fontSize: 11, fontWeight: "600" },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E6DFD3",
    backgroundColor: "#FFFFFF",
  },
  chipText: { fontSize: 12, fontWeight: "700", color: "#645E78" },
  tplCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  tplHeader: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  tplTitle: { fontFamily: "serif", fontSize: 22, fontWeight: "700", color: "#1E1B2E", flex: 1 },
  proPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#1B1035",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  proText: { color: "#F5D08A", fontSize: 10, fontWeight: "800" },
  tplDesc: { fontSize: 12, color: "#645E78", marginTop: 4, lineHeight: 18 },
  useBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#F7EFE0",
    borderWidth: 1,
    borderColor: "rgba(198,161,91,0.5)",
    borderRadius: 14,
    paddingVertical: 12,
  },
  useBtnText: { color: "#4C1D95", fontWeight: "800", fontSize: 13 },
});
