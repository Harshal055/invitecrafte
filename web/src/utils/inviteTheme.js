import { DESIGN_THEMES } from "@design-engine/index.js";

/**
 * Maps an invitation theme onto the app's colour tokens, so guest pages
 * take on the look of the card the host designed.
 */
export function inviteThemeStyle(themeId) {
  const theme = DESIGN_THEMES[themeId] || DESIGN_THEMES["royal-gold"];
  const mix = (color, amount, base) => `color-mix(in srgb, ${color} ${amount}%, ${base})`;
  const isDark = parseInt(theme.background.slice(1, 3), 16) < 128;

  return {
    "--color-canvas": theme.background,
    "--color-surface": isDark ? theme.surfaceAccent : "#FFFFFF",
    "--color-sunken": isDark ? mix("#000000", 18, theme.surfaceAccent) : mix(theme.surfaceAccent, 55, "#FFFFFF"),
    "--color-line": mix(theme.accentColor, 32, isDark ? theme.surfaceAccent : "#FFFFFF"),
    "--color-brand": theme.primaryColor,
    "--color-brand-dark": mix(theme.primaryColor, 85, "#000000"),
    "--color-on-brand": isDark ? theme.background : "#FFFFFF",
    "--color-accent": theme.accentColor,
    "--color-accent-soft": mix(theme.accentColor, 16, isDark ? theme.surfaceAccent : "#FFFFFF"),
    "--color-accent-ink": isDark ? theme.accentColor : mix(theme.accentColor, 70, "#000000"),
    "--color-night": isDark ? theme.background : mix(theme.primaryColor, 50, "#000000"),
    "--color-ink": theme.textColor,
    "--color-muted": theme.mutedColor,
    backgroundColor: theme.background,
    color: theme.textColor,
  };
}
