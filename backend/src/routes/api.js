import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import {
  STARTER_TEMPLATES,
  DESIGN_THEMES,
  REVEAL_STYLES,
  applyAiDesignInstruction,
  interpolateText,
  canGuestSeeSubEvent,
} from "../../../packages/design-engine/index.js";
import { store, persistStore } from "../services/dataService.js";
import { generateInviteToken, hashToken, signAccessToken } from "../utils/tokens.js";
import { requireAuth } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

const router = express.Router();

function computeEventStats(eventId) {
  const guests = store.guests.filter((g) => g.eventId === eventId);
  return {
    totalGuests: guests.length,
    accepted: guests.filter((g) => g.rsvp.status === "accepted").length,
    maybe: guests.filter((g) => g.rsvp.status === "maybe").length,
    declined: guests.filter((g) => g.rsvp.status === "declined").length,
    pending: guests.filter((g) => g.rsvp.status === "pending").length,
    headcount: guests
      .filter((g) => g.rsvp.status === "accepted")
      .reduce((sum, g) => sum + (Number(g.rsvp.guestCount) || 1), 0),
  };
}

function normalizePhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function makeUniqueSlug(baseText) {
  const base =
    String(baseText || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "event";
  let candidate = base;
  let n = 2;
  while (store.events.some((e) => e.slug === candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
}

// --- Auth ---
router.post("/auth/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Name, email, and password are required." });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const exists = store.users.find((u) => u.email === normalizedEmail);
  if (exists) {
    return res.status(409).json({ success: false, message: "An account with this email already exists." });
  }

  const user = {
    id: `user-${Date.now()}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(String(password), 8),
    role: "user",
    subscription: { plan: "free", expiresAt: null },
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  persistStore();

  const token = signAccessToken(user);
  return res.status(201).json({
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, subscription: user.subscription },
  });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = store.users.find((u) => u.email === normalizedEmail);

  if (!user) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  const valid = await bcrypt.compare(String(password || ""), user.passwordHash);
  if (!valid) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  const token = signAccessToken(user);
  return res.json({
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, subscription: user.subscription },
  });
});

router.get("/users/me", requireAuth, (req, res) => {
  const user = store.users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  return res.json({
    success: true,
    user: { id: user.id, name: user.name, email: user.email, subscription: user.subscription },
  });
});

// --- Templates & Themes ---
router.get("/templates", (req, res) => {
  const { category } = req.query;
  const list =
    category && category !== "all"
      ? STARTER_TEMPLATES.filter((t) => t.category === category)
      : STARTER_TEMPLATES;
  return res.json({
    success: true,
    templates: list,
    themes: Object.values(DESIGN_THEMES),
    revealStyles: REVEAL_STYLES,
  });
});

// --- Events ---
router.get("/events", (req, res) => {
  const enriched = store.events.map((evt) => ({
    ...evt,
    stats: computeEventStats(evt.id),
  }));
  return res.json({ success: true, events: enriched, guests: store.guests });
});

router.post("/events", (req, res) => {
  const {
    title,
    eventType,
    templateId = "tpl-royal-wedding",
    prompt = "",
    designData,
    venue,
    eventDate,
  } = req.body || {};

  const template = STARTER_TEMPLATES.find((t) => t.id === templateId) || STARTER_TEMPLATES[0];
  let resolvedDesign = designData
    ? JSON.parse(JSON.stringify(designData))
    : JSON.parse(JSON.stringify(template.designData));

  if (prompt && String(prompt).trim()) {
    resolvedDesign = applyAiDesignInstruction(resolvedDesign, String(prompt));
  }

  const category = eventType || template.category;
  const resolvedTitle =
    title ||
    `${resolvedDesign.fields.headline} — ${category[0].toUpperCase()}${category.slice(1)}`;
  const event = {
    id: `evt-${Date.now()}`,
    slug: makeUniqueSlug(resolvedDesign.fields.headline || resolvedTitle),
    ownerId: "user-demo-1",
    eventType: category,
    title: resolvedTitle,
    accessMode: req.body?.accessMode === "public" ? "public" : "private",
    privateLockEnabled: Boolean(req.body?.privateLockEnabled),
    privatePin: String(req.body?.privatePin || "").slice(0, 8),
    hosts: { primaryName: "", secondaryName: "" },
    eventDate: eventDate || "2027-05-20T19:00:00+05:30",
    venue: venue || {
      name: resolvedDesign.fields.venueName,
      address: resolvedDesign.fields.venueAddress,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${resolvedDesign.fields.venueName} ${resolvedDesign.fields.venueAddress}`
      )}`,
    },
    templateId: template.id,
    designData: resolvedDesign,
    status: "draft",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.events.unshift(event);
  persistStore();
  return res.status(201).json({ success: true, event: { ...event, stats: computeEventStats(event.id) } });
});

router.get("/events/:id", (req, res) => {
  const event = store.events.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  const guests = store.guests.filter((g) => g.eventId === event.id);
  return res.json({
    success: true,
    event: { ...event, stats: computeEventStats(event.id) },
    guests,
  });
});

router.patch("/events/:id", (req, res) => {
  const event = store.events.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const allowed = [
    "title",
    "slug",
    "eventType",
    "designData",
    "venue",
    "eventDate",
    "status",
    "hosts",
    "accessMode",
    "privateLockEnabled",
    "privatePin",
  ];
  for (const key of allowed) {
    if (req.body && req.body[key] !== undefined) {
      event[key] = req.body[key];
    }
  }

  if (event.designData?.fields) {
    event.venue = {
      ...(event.venue || {}),
      name: event.designData.fields.venueName || event.venue?.name || "",
      address: event.designData.fields.venueAddress || event.venue?.address || "",
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${event.designData.fields.venueName || ""} ${event.designData.fields.venueAddress || ""}`.trim()
      )}`,
    };
  }

  event.updatedAt = new Date().toISOString();
  persistStore();
  return res.json({ success: true, event: { ...event, stats: computeEventStats(event.id) } });
});

router.delete("/events/:id", (req, res) => {
  const idx = store.events.findIndex((e) => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: "Event not found" });
  store.events.splice(idx, 1);
  store.guests = store.guests.filter((g) => g.eventId !== req.params.id);
  store.links = store.links.filter((l) => l.eventId !== req.params.id);
  persistStore();
  return res.json({ success: true });
});

// --- Guests & Personalized Links ---
function createGuestRecord(eventId, { name, phone = "", email = "", plusOneAllowed = true, group = "general" }) {
  const rawToken = generateInviteToken();
  const validGroup = ["vip", "family", "friends", "general"].includes(group) ? group : "general";
  const guest = {
    id: `gst-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    eventId,
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: String(email).trim(),
    group: validGroup,
    plusOneAllowed: Boolean(plusOneAllowed),
    shared: false,
    token: rawToken,
    status: "active",
    checkedIn: false,
    checkedInAt: null,
    viewCount: 0,
    lastViewedAt: null,
    rsvp: { status: "pending", guestCount: 1, message: "", respondedAt: null, passCode: null },
  };

  store.guests.unshift(guest);
  store.links.push({
    id: `lnk-${guest.id}`,
    eventId,
    guestId: guest.id,
    tokenHash: hashToken(rawToken),
    status: "active",
    viewCount: 0,
    lastViewedAt: null,
    createdAt: new Date().toISOString(),
  });
  return guest;
}

router.get("/events/:id/guests", (req, res) => {
  const guests = store.guests.filter((g) => g.eventId === req.params.id);
  return res.json({ success: true, guests });
});

router.post("/events/:id/guests", (req, res) => {
  const event = store.events.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const { name, phone = "", email = "", plusOneAllowed = true, group = "general" } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: "Guest name is required." });
  }

  const guest = createGuestRecord(event.id, { name, phone, email, plusOneAllowed, group });
  persistStore();
  return res.status(201).json({ success: true, guest });
});

router.post("/events/:id/guests/import", (req, res) => {
  const event = store.events.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const items = Array.isArray(req.body?.guests) ? req.body.guests : [];
  const created = [];
  for (const item of items) {
    if (item && item.name && String(item.name).trim()) {
      created.push(createGuestRecord(event.id, item));
    }
  }
  persistStore();
  return res.status(201).json({ success: true, guests: created });
});

router.patch("/guests/:guestId", (req, res) => {
  const guest = store.guests.find((g) => g.id === req.params.guestId);
  if (!guest) return res.status(404).json({ success: false, message: "Guest not found" });

  if (typeof req.body?.shared === "boolean") {
    guest.shared = req.body.shared;
  }
  if (["vip", "family", "friends", "general"].includes(req.body?.group)) {
    guest.group = req.body.group;
  }
  if (typeof req.body?.checkedIn === "boolean") {
    guest.checkedIn = req.body.checkedIn;
    guest.checkedInAt = req.body.checkedIn ? new Date().toISOString() : null;
  }
  if (req.body?.status === "active" || req.body?.status === "revoked") {
    guest.status = req.body.status;
    const link = store.links.find((l) => l.guestId === guest.id);
    if (link) link.status = req.body.status;
  }

  persistStore();
  return res.json({ success: true, guest });
});

// --- Live Venue Gate QR Check-In Verification ---
function extractPassCode(raw = "") {
  const text = String(raw || "").trim();
  const qrMatch = text.match(/PASS:([A-Z0-9-]+)/i);
  return (qrMatch ? qrMatch[1] : text).toUpperCase().trim();
}

router.post("/events/:id/checkin", (req, res) => {
  const eventId = req.params.id;
  const code = extractPassCode(req.body?.code || req.body?.qrData || "");
  if (!code) {
    return res.status(400).json({
      success: false,
      status: "INVALID",
      message: "Please scan a QR pass or enter a pass code.",
    });
  }

  const guest = store.guests.find(
    (g) =>
      g.eventId === eventId &&
      ((g.rsvp?.passCode && g.rsvp.passCode.toUpperCase() === code) || g.token.toUpperCase() === code)
  );

  if (!guest) {
    return res.status(404).json({
      success: false,
      status: "INVALID",
      message: `Pass "${code}" was not found for this event.`,
    });
  }

  if (guest.status === "revoked") {
    return res.status(403).json({
      success: false,
      status: "REVOKED",
      guest,
      message: `${guest.name}'s invitation has been revoked by the host.`,
    });
  }

  if (guest.rsvp?.status !== "accepted") {
    return res.status(403).json({
      success: false,
      status: "NOT_CONFIRMED",
      guest,
      message: `${guest.name}'s RSVP status is "${guest.rsvp?.status || "pending"}" (not accepted).`,
    });
  }

  if (guest.checkedIn) {
    const timeStr = guest.checkedInAt
      ? new Date(guest.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "earlier";
    return res.status(409).json({
      success: false,
      status: "ALREADY_USED",
      guest,
      message: `DUPLICATE PASS! ${guest.name} already checked in at ${timeStr}.`,
    });
  }

  guest.checkedIn = true;
  guest.checkedInAt = new Date().toISOString();
  persistStore();

  return res.json({
    success: true,
    status: "CHECKED_IN",
    guest,
    message: `Verified! Welcome ${guest.name} (Admits ${guest.rsvp.guestCount || 1}).`,
  });
});

router.post("/guests/:guestId/reset-checkin", (req, res) => {
  const guest = store.guests.find((g) => g.id === req.params.guestId);
  if (!guest) return res.status(404).json({ success: false, message: "Guest not found" });
  guest.checkedIn = false;
  guest.checkedInAt = null;
  persistStore();
  return res.json({ success: true, guest });
});

router.post("/guests/:guestId/regenerate", (req, res) => {
  const guest = store.guests.find((g) => g.id === req.params.guestId);
  if (!guest) return res.status(404).json({ success: false, message: "Guest not found" });

  const newToken = generateInviteToken();
  guest.token = newToken;
  guest.status = "active";

  const link = store.links.find((l) => l.guestId === guest.id);
  if (link) {
    link.tokenHash = hashToken(newToken);
    link.status = "active";
  } else {
    store.links.push({
      id: `lnk-${guest.id}`,
      eventId: guest.eventId,
      guestId: guest.id,
      tokenHash: hashToken(newToken),
      status: "active",
      viewCount: 0,
      lastViewedAt: null,
      createdAt: new Date().toISOString(),
    });
  }

  persistStore();
  return res.json({ success: true, guest });
});

// --- Single Event Link: Public & Private (Phone Lookup / Self-Register) ---
router.get("/public/events/:slug", (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  const event = store.events.find((e) => e.slug === slug || e.id === slug);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event link not found." });
  }

  // Privacy: never leak venue address, Google Maps, schedule, or guest list before phone verification!
  return res.json({
    success: true,
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      eventType: event.eventType,
      accessMode: event.accessMode || "private",
      themeId: event.designData?.themeId || "royal-gold",
      eyebrow: event.designData?.fields?.eyebrow || "YOU'RE INVITED",
      headline: event.designData?.fields?.headline || event.title,
      dateLabel: event.designData?.fields?.dateLabel || "",
    },
  });
});

router.post("/public/events/:slug/access", (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  const event = store.events.find((e) => e.slug === slug || e.id === slug);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event link not found." });
  }

  const normalized = normalizePhone(req.body?.phone || "");
  if (normalized.length < 7) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid mobile number.",
    });
  }

  // 1. Check if this phone number is already on the host's invited guest list
  const existingGuest = store.guests.find(
    (g) =>
      g.eventId === event.id &&
      g.status !== "revoked" &&
      normalizePhone(g.phone) === normalized
  );

  if (existingGuest) {
    return res.json({
      success: true,
      matched: true,
      token: existingGuest.token,
      guestName: existingGuest.name,
      verifyCode: normalized.slice(-4),
    });
  }

  // 2. If event is PRIVATE (invite-only), block uninvited numbers completely!
  if ((event.accessMode || "private") === "private") {
    return res.status(403).json({
      success: false,
      code: "NOT_INVITED",
      message:
        "This is a private invite-only event. Your phone number is not on the guest list — please contact the host.",
    });
  }

  // 3. If event is PUBLIC (open registration), require guest name and create their personalized link!
  const guestName = String(req.body?.name || "").trim();
  if (!guestName) {
    return res.status(400).json({
      success: false,
      code: "NAME_REQUIRED",
      message: "Please enter your full name to generate your personal invitation.",
    });
  }

  const newGuest = createGuestRecord(event.id, {
    name: guestName,
    phone: String(req.body?.phone || "").trim(),
    plusOneAllowed: true,
  });
  newGuest.shared = true;
  persistStore();

  return res.status(201).json({
    success: true,
    registered: true,
    token: newGuest.token,
    guestName: newGuest.name,
    verifyCode: normalized.slice(-4),
  });
});

// --- AI Design Assistant ---
router.post("/ai/edit", (req, res) => {
  const { designData, prompt, eventId } = req.body || {};
  if (!designData || !prompt) {
    return res.status(400).json({ success: false, message: "designData and prompt are required." });
  }

  const updated = applyAiDesignInstruction(designData, prompt);
  if (eventId) {
    const event = store.events.find((e) => e.id === eventId);
    if (event) {
      event.designData = updated;
      event.updatedAt = new Date().toISOString();
      persistStore();
    }
  }

  return res.json({
    success: true,
    designData: updated,
    summary: `Applied structured AI styling for: "${prompt}"`,
  });
});

// --- Public Personalized Invitation & RSVP (No Login Required) ---
function isCodeValidForGuest(event, guest, suppliedCode = "") {
  const code = String(suppliedCode || "").trim();
  if (!code) return false;
  const phoneDigits = normalizePhone(guest.phone);
  const last4 = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : "";
  const eventPin = String(event.privatePin || "").trim();
  if (last4 && code === last4) return true;
  if (eventPin && code === eventPin) return true;
  return false;
}

router.get("/public/invites/:token", (req, res) => {
  const tokenHash = hashToken(req.params.token);
  const link = store.links.find((l) => l.tokenHash === tokenHash && l.status === "active");
  if (!link) {
    return res.status(404).json({ success: false, message: "Invitation link is invalid or has been revoked." });
  }

  const event = store.events.find((e) => e.id === link.eventId);
  const guest = store.guests.find((g) => g.id === link.guestId);
  if (!event || !guest || guest.status === "revoked") {
    return res.status(404).json({ success: false, message: "Invitation not found." });
  }

  // Enforce Private Lock if enabled by host: hide venue, schedule & full card until verified!
  const suppliedCode = String(req.query.verify || "");
  if (event.privateLockEnabled && !isCodeValidForGuest(event, guest, suppliedCode)) {
    const hasPhone = normalizePhone(guest.phone).length >= 4;
    return res.json({
      success: true,
      locked: true,
      preview: {
        title: event.title,
        headline: event.designData?.fields?.headline || event.title,
        themeId: event.designData?.themeId || "royal-gold",
        guestFirstName: guest.name.split(" ")[0],
        hint: hasPhone
          ? "Enter the last 4 digits of your invited phone number (or event PIN)"
          : "Enter the private event PIN shared by the host",
      },
    });
  }

  const now = new Date().toISOString();
  link.viewCount += 1;
  link.lastViewedAt = now;
  guest.viewCount = link.viewCount;
  guest.lastViewedAt = now;
  persistStore();

  // Collect public guest blessings (first names + messages only, no contact details!)
  const wishes = store.guests
    .filter((g) => g.eventId === event.id && g.rsvp?.message && g.rsvp.message.trim())
    .slice(0, 8)
    .map((g) => ({
      name: g.name.split(" ")[0],
      status: g.rsvp.status,
      message: g.rsvp.message,
    }));

  // Per-guest sub-event privacy: filter schedule BEFORE sending JSON so uninvited private parties stay completely hidden!
  const filteredDesignData = JSON.parse(JSON.stringify(event.designData));
  if (Array.isArray(filteredDesignData.schedule)) {
    filteredDesignData.schedule = filteredDesignData.schedule.filter((item) =>
      canGuestSeeSubEvent(guest.group || "general", item.audience || "all")
    );
  }

  return res.json({
    success: true,
    locked: false,
    invitation: {
      eventId: event.id,
      title: event.title,
      eventType: event.eventType,
      eventDate: event.eventDate,
      venue: event.venue,
      designData: filteredDesignData,
      personalizedGreeting: interpolateText(event.designData.fields.greeting, {
        guest_name: guest.name.split(" ")[0],
      }),
      guest: {
        name: guest.name,
        group: guest.group || "general",
        plusOneAllowed: guest.plusOneAllowed,
        rsvp: guest.rsvp,
      },
      wishes,
      viewCount: link.viewCount,
    },
  });
});

router.post("/public/invites/:token/verify", (req, res) => {
  const tokenHash = hashToken(req.params.token);
  const link = store.links.find((l) => l.tokenHash === tokenHash && l.status === "active");
  if (!link) {
    return res.status(404).json({ success: false, message: "Invitation link is invalid or revoked." });
  }
  const event = store.events.find((e) => e.id === link.eventId);
  const guest = store.guests.find((g) => g.id === link.guestId);
  if (!event || !guest || guest.status === "revoked") {
    return res.status(404).json({ success: false, message: "Invitation not found." });
  }

  const code = String(req.body?.code || "").trim();
  if (!isCodeValidForGuest(event, guest, code)) {
    return res.status(403).json({
      success: false,
      message: "Incorrect verification code. Please check your invited phone digits or event PIN.",
    });
  }

  return res.json({ success: true, verified: true });
});

router.post("/public/invites/:token/rsvp", (req, res) => {
  const tokenHash = hashToken(req.params.token);
  const link = store.links.find((l) => l.tokenHash === tokenHash && l.status === "active");
  if (!link) {
    return res.status(404).json({ success: false, message: "Invitation link is invalid or revoked." });
  }

  const guest = store.guests.find((g) => g.id === link.guestId);
  if (!guest || guest.status === "revoked") {
    return res.status(404).json({ success: false, message: "Guest not found." });
  }

  const { status, guestCount = 1, message = "" } = req.body || {};
  if (!["accepted", "maybe", "declined"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid RSVP status." });
  }

  const shortTag = guest.name
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 4)
    .toUpperCase() || "VIP";

  guest.rsvp = {
    status,
    guestCount: Math.max(1, Math.min(10, Number(guestCount) || 1)),
    message: String(message).slice(0, 300),
    respondedAt: new Date().toISOString(),
    passCode:
      status === "accepted"
        ? guest.rsvp?.passCode || `IC-${shortTag}-${String(Math.floor(10 + Math.random() * 90))}`
        : null,
  };

  persistStore();
  return res.json({ success: true, rsvp: guest.rsvp });
});

// --- Media Uploads (Couple Photo / Crest) ---
router.post("/uploads/image", (req, res) => {
  const { dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== "string") {
    return res.status(400).json({ success: false, message: "Image dataUrl is required." });
  }

  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({
      success: false,
      message: "Only PNG, JPG, or WEBP images are supported.",
    });
  }

  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 4.5 * 1024 * 1024) {
    return res.status(413).json({ success: false, message: "Image must be under 4.5 MB." });
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const filename = `couple-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);

  return res.status(201).json({
    success: true,
    url: `/uploads/${filename}`,
    filename,
  });
});

// --- Scannable QR Code SVG for VIP Guest Entry Passes ---
router.get("/public/qr.svg", async (req, res) => {
  const data = String(req.query.data || "").slice(0, 240);
  if (!data) {
    return res.status(400).send("Missing data parameter");
  }
  try {
    const svg = await QRCode.toString(data, {
      type: "svg",
      margin: 1,
      width: 180,
      color: { dark: "#1E1B2E", light: "#FFFFFF" },
    });
    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(svg);
  } catch {
    return res.status(500).send("Failed to generate QR code");
  }
});

export default router;
