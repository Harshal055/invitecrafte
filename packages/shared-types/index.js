/**
 * InviteCraft Design System Tokens & Shared Domain Constants
 * Used across PC Web, Mobile (Expo), and Backend.
 */

export const BRAND = {
  name: "InviteCraft",
  tagline: "Craft unforgettable invitations, personalized for every guest.",
  domain: "invitecraft.in",
};

export const THEME = {
  colors: {
    warmWhite: "#FAF8F5",
    surface: "#FFFFFF",
    surfaceAlt: "#F3EFE8",
    border: "#E6DFD3",
    deepViolet: "#4C1D95",
    deepVioletDark: "#3B1378",
    deepVioletSoft: "#EDE9FE",
    champagneGold: "#C6A15B",
    champagneGoldDark: "#A6823F",
    champagneGoldSoft: "#F7EFE0",
    ink: "#1E1B2E",
    inkMuted: "#645E78",
    success: "#15803D",
    warning: "#B45309",
    danger: "#B91C1C",
  },
  fonts: {
    ui: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    serif: "'Cormorant Garamond', Georgia, serif",
  },
};

export const EVENT_CATEGORIES = [
  { id: "all", label: "All Events" },
  { id: "wedding", label: "Wedding" },
  { id: "engagement", label: "Engagement" },
  { id: "birthday", label: "Birthday" },
  { id: "reception", label: "Reception" },
  { id: "housewarming", label: "Housewarming" },
];

export const RSVP_STATUSES = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  MAYBE: "maybe",
  DECLINED: "declined",
};
