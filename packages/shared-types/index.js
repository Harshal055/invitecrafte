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
    canvas: "#F6F8F6",
    surface: "#FFFFFF",
    surfaceAlt: "#EBEFEC",
    border: "#D9E0DB",
    brand: "#0B5D4E",
    brandDark: "#08473C",
    brandSoft: "#E0EEE9",
    accent: "#F2A41F",
    accentInk: "#875000",
    accentSoft: "#FDF1DA",
    ink: "#13201C",
    inkMuted: "#55645D",
    success: "#15803D",
    warning: "#B45309",
    danger: "#B91C1C",
  },
  fonts: {
    ui: "'Figtree', system-ui, -apple-system, sans-serif",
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

export const SUBSCRIPTION_PLANS = [
  {
    id: "free",
    name: "Starter Free",
    priceInr: 0,
    guestLimit: 25,
    premiumTemplates: false,
    vipPrivacy: false,
    badge: "Free Forever",
    features: [
      "Up to 25 personalized guest links",
      "Free designer templates & AI edits",
      "Live RSVP & Google Maps directions",
      "Celebration Photo Wall",
    ],
  },
  {
    id: "basic",
    name: "Celebration Basic",
    priceInr: 99,
    guestLimit: 100,
    premiumTemplates: true,
    vipPrivacy: false,
    badge: "Great for Parties",
    features: [
      "Up to 100 personalized guest links",
      "Unlock all Premium designer templates",
      "1080×1512 HD PNG card export",
      "WhatsApp Broadcast Send Queue",
    ],
  },
  {
    id: "premium",
    name: "Studio Premium",
    priceInr: 299,
    guestLimit: 500,
    premiumTemplates: true,
    vipPrivacy: true,
    badge: "Most Popular",
    features: [
      "Up to 500 personalized guest links",
      "All Premium templates + multi-language AI",
      "VIP QR Entry Passes & Gate Scanner",
      "Private Lock PIN & Phone Lookup Gate",
    ],
  },
  {
    id: "wedding",
    name: "Royal Wedding Suite",
    priceInr: 599,
    guestLimit: 5000,
    premiumTemplates: true,
    vipPrivacy: true,
    badge: "All-Access Royal",
    features: [
      "Unlimited family & VIP guest tiers (5,000)",
      "Sub-event audience privacy (VIP After-Party)",
      "Live Guest Celebration Photo Wall + Moderation",
      "Priority AI copywriting & multi-event suite",
    ],
  },
];
