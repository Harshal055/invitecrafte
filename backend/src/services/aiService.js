import {
  DESIGN_THEMES,
  FONT_PAIRINGS,
  REVEAL_STYLES,
  MUSIC_STYLES,
  SCHEDULE_AUDIENCES,
  applyAiDesignInstruction,
} from "../../../packages/design-engine/index.js";

const VALID_THEMES = Object.keys(DESIGN_THEMES);
const VALID_FONTS = FONT_PAIRINGS.map((f) => f.id);
const VALID_REVEALS = REVEAL_STYLES.map((r) => r.id);
const VALID_MUSIC = MUSIC_STYLES.map((m) => m.id);
const VALID_AUDIENCES = SCHEDULE_AUDIENCES.map((a) => a.id);

// Override with GEMINI_MODEL to pin a specific model; the default alias follows Google's newest Flash model
const GEMINI_MODEL = () => process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest";

export async function generateOrEditWithAi(baseDesignData, prompt = "") {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) {
    return { designData: baseDesignData, provider: "none" };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      designData: applyAiDesignInstruction(baseDesignData, cleanPrompt),
      provider: "rule-engine",
    };
  }

  const systemPrompt = [
    "You are InviteCraft's luxury digital invitation JSON designer.",
    `Allowed themeId: ${VALID_THEMES.join(", ")}.`,
    `Allowed fontId: ${VALID_FONTS.join(", ")}.`,
    `Allowed revealStyle: ${VALID_REVEALS.join(", ")}.`,
    `Allowed musicStyle: ${VALID_MUSIC.join(", ")}.`,
    `Allowed schedule[].audience: ${VALID_AUDIENCES.join(", ")}.`,
    "Preserve {{guest_name}} inside fields.greeting so personalized guest greetings continue working.",
    "Return ONLY valid JSON matching the input designData structure.",
  ].join(" ");

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL()}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Current designData JSON:\n${JSON.stringify(baseDesignData)}\n\nCreator instruction: ${cleanPrompt}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("Empty Gemini response");
    const parsed = JSON.parse(rawText);

    const merged = {
      ...baseDesignData,
      ...parsed,
      themeId: VALID_THEMES.includes(parsed.themeId) ? parsed.themeId : baseDesignData.themeId,
      fontId: VALID_FONTS.includes(parsed.fontId) ? parsed.fontId : baseDesignData.fontId,
      revealStyle: VALID_REVEALS.includes(parsed.revealStyle)
        ? parsed.revealStyle
        : baseDesignData.revealStyle,
      musicStyle: VALID_MUSIC.includes(parsed.musicStyle)
        ? parsed.musicStyle
        : baseDesignData.musicStyle || "royal-chimes",
      fields: {
        ...baseDesignData.fields,
        ...(parsed.fields || {}),
      },
      schedule: Array.isArray(parsed.schedule)
        ? parsed.schedule.map((item) => ({
            name: String(item?.name || "Ceremony"),
            time: String(item?.time || ""),
            location: String(item?.location || ""),
            audience: VALID_AUDIENCES.includes(item?.audience) ? item.audience : "all",
          }))
        : baseDesignData.schedule,
    };

    if (!String(merged.fields.greeting || "").includes("{{guest_name}}")) {
      merged.fields.greeting = baseDesignData.fields.greeting;
    }

    return { designData: merged, provider: "gemini" };
  } catch (err) {
    console.warn("[InviteCraft AI] Falling back to local rule engine:", err.message);
    return {
      designData: applyAiDesignInstruction(baseDesignData, cleanPrompt),
      provider: "rule-engine",
    };
  }
}
