import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { Sparkles, Calendar, Clock, MapPin } from "lucide-react-native";
import { DESIGN_THEMES, interpolateText } from "../../../packages/design-engine";
import { BACKEND_HOST } from "../services/api";

function resolveMobileAsset(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `http://${BACKEND_HOST}:8081${url.startsWith("/") ? url : `/${url}`}`;
}

export default function MobileInvitationCard({ designData, guestName = "Amit", compact = false }) {
  if (!designData) return null;

  const theme = DESIGN_THEMES[designData.themeId] || DESIGN_THEMES["royal-gold"];
  const fields = designData.fields || {};
  const greeting = interpolateText(fields.greeting, { guest_name: guestName });
  const photoUrl = resolveMobileAsset(designData.photoUrl);
  const photoShape = designData.photoShape || "arch";

  const photoWidth = compact ? 58 : 108;
  const photoHeight =
    photoShape === "circle"
      ? photoWidth
      : photoShape === "rounded"
      ? Math.round(photoWidth * 0.78)
      : Math.round(photoWidth * 1.22);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.background,
          borderColor: `${theme.accentColor}77`,
          padding: compact ? 10 : 14,
          minHeight: compact ? 248 : 438,
        },
      ]}
    >
      {/* Subtle top luxury ambient halo */}
      <View
        pointerEvents="none"
        style={[
          styles.topGlow,
          { backgroundColor: `${theme.accentColor}1E` },
        ]}
      />

      {/* Double-layered editorial frame */}
      <View
        style={[
          styles.outerFrame,
          {
            borderColor: `${theme.accentColor}66`,
            padding: compact ? 4 : 6,
          },
        ]}
      >
        <View
          style={[
            styles.innerFrame,
            {
              borderColor: `${theme.accentColor}AA`,
              paddingHorizontal: compact ? 12 : 20,
              paddingVertical: compact ? 12 : 22,
            },
          ]}
        >
          {/* Corner Gold Diamonds */}
          <View style={[styles.cornerDot, styles.tl, { backgroundColor: theme.accentColor }]} />
          <View style={[styles.cornerDot, styles.tr, { backgroundColor: theme.accentColor }]} />
          <View style={[styles.cornerDot, styles.bl, { backgroundColor: theme.accentColor }]} />
          <View style={[styles.cornerDot, styles.br, { backgroundColor: theme.accentColor }]} />

          {/* Top Crest or Couple Photo */}
          {photoUrl ? (
            <View
              style={{
                width: photoWidth + 6,
                height: photoHeight + 6,
                padding: 3,
                marginBottom: 8,
                borderWidth: 1.5,
                borderColor: theme.accentColor,
                borderTopLeftRadius: photoShape === "rounded" ? 14 : photoWidth,
                borderTopRightRadius: photoShape === "rounded" ? 14 : photoWidth,
                borderBottomLeftRadius: photoShape === "circle" ? photoWidth : 12,
                borderBottomRightRadius: photoShape === "circle" ? photoWidth : 12,
                overflow: "hidden",
              }}
            >
              <Image
                source={{ uri: photoUrl }}
                style={{
                  width: "100%",
                  height: "100%",
                  borderTopLeftRadius: photoShape === "rounded" ? 11 : photoWidth,
                  borderTopRightRadius: photoShape === "rounded" ? 11 : photoWidth,
                  borderBottomLeftRadius: photoShape === "circle" ? photoWidth : 9,
                  borderBottomRightRadius: photoShape === "circle" ? photoWidth : 9,
                }}
                resizeMode="cover"
              />
            </View>
          ) : (
            <View
              style={[
                styles.crestBadge,
                {
                  width: compact ? 28 : 42,
                  height: compact ? 28 : 42,
                  backgroundColor: `${theme.accentColor}22`,
                  borderColor: `${theme.accentColor}88`,
                },
              ]}
            >
              <Sparkles size={compact ? 12 : 18} color={theme.accentColor} />
            </View>
          )}

          <Text
            style={[
              styles.eyebrow,
              { color: theme.accentColor, fontSize: compact ? 7.5 : 10 },
            ]}
          >
            {fields.eyebrow}
          </Text>

          <View
            style={[
              styles.greetingPill,
              {
                backgroundColor: theme.surfaceAccent,
                borderColor: `${theme.accentColor}44`,
              },
            ]}
          >
            <Text
              style={{
                color: theme.primaryColor,
                fontSize: compact ? 9.5 : 12,
                fontWeight: "700",
                letterSpacing: 0.3,
              }}
            >
              {greeting}
            </Text>
          </View>

          <Text
            style={[
              styles.headline,
              {
                color: theme.primaryColor,
                fontSize: compact ? 22 : 34,
              },
            ]}
          >
            {fields.headline}
          </Text>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: `${theme.accentColor}77` }]} />
            <View style={[styles.dividerDiamond, { backgroundColor: theme.accentColor }]} />
            <View style={[styles.dividerLine, { backgroundColor: `${theme.accentColor}77` }]} />
          </View>

          <Text
            numberOfLines={compact ? 2 : 3}
            style={[
              styles.subtitle,
              { color: theme.mutedColor, fontSize: compact ? 9.5 : 13 },
            ]}
          >
            {fields.subtitle}
          </Text>

          <View
            style={[
              styles.metaBox,
              {
                backgroundColor: `${theme.surfaceAccent}EB`,
                borderColor: `${theme.accentColor}45`,
                paddingVertical: compact ? 8 : 13,
                paddingHorizontal: compact ? 10 : 14,
              },
            ]}
          >
            <View style={styles.metaRow}>
              <Calendar size={compact ? 10 : 13} color={theme.accentColor} />
              <Text
                style={{
                  color: theme.primaryColor,
                  fontWeight: "700",
                  fontSize: compact ? 9.5 : 12.5,
                }}
              >
                {fields.dateLabel}
              </Text>
              <Text style={{ color: theme.accentColor, fontSize: compact ? 9 : 12 }}>·</Text>
              <Clock size={compact ? 10 : 13} color={theme.accentColor} />
              <Text
                style={{
                  color: theme.primaryColor,
                  fontWeight: "700",
                  fontSize: compact ? 9.5 : 12.5,
                }}
              >
                {fields.timeLabel}
              </Text>
            </View>

            <View style={[styles.metaRow, { marginTop: 5 }]}>
              <MapPin size={compact ? 10 : 13} color={theme.accentColor} />
              <Text
                numberOfLines={1}
                style={{
                  color: theme.textColor,
                  fontSize: compact ? 9 : 12,
                  fontWeight: "600",
                  flexShrink: 1,
                }}
              >
                {fields.venueName}
              </Text>
            </View>
          </View>

          {!compact && !!fields.footerNote && (
            <Text
              style={{
                color: theme.mutedColor,
                fontSize: 11,
                fontStyle: "italic",
                textAlign: "center",
                marginTop: 10,
              }}
            >
              {fields.footerNote}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#1A0E33",
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  topGlow: {
    position: "absolute",
    top: -60,
    alignSelf: "center",
    width: 240,
    height: 180,
    borderRadius: 120,
  },
  outerFrame: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
  },
  innerFrame: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.4,
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
  },
  cornerDot: {
    position: "absolute",
    width: 6,
    height: 6,
    transform: [{ rotate: "45deg" }],
  },
  tl: { top: 8, left: 8 },
  tr: { top: 8, right: 8 },
  bl: { bottom: 8, left: 8 },
  br: { bottom: 8, right: 8 },
  crestBadge: {
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  eyebrow: {
    letterSpacing: 2.2,
    fontWeight: "700",
    textAlign: "center",
  },
  greetingPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 8,
  },
  headline: {
    fontFamily: "serif",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 6,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 7,
  },
  dividerLine: {
    height: 1,
    width: 34,
  },
  dividerDiamond: {
    width: 6,
    height: 6,
    transform: [{ rotate: "45deg" }],
  },
  subtitle: {
    textAlign: "center",
    lineHeight: 19,
  },
  metaBox: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 12,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    flexWrap: "wrap",
  },
});
