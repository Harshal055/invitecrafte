import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import QRCode from "qrcode";
import {
  STARTER_TEMPLATES,
  DESIGN_THEMES,
  REVEAL_STYLES,
  interpolateText,
  canGuestSeeSubEvent,
  parseEventDate,
} from "../../../packages/design-engine/index.js";
import { SUBSCRIPTION_PLANS } from "../../../packages/shared-types/index.js";
import { store, persistStore } from "../services/dataService.js";
import { generateOrEditWithAi } from "../services/aiService.js";
import {
  createCheckoutOrder,
  orderMatchesPurchase,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../services/billingService.js";
import { storeImageDataUrl } from "../services/mediaService.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../services/mailService.js";
import { DEMO_USER_ID, demoAccountEnabled, generateInviteToken, hashToken, signAccessToken } from "../utils/tokens.js";
import { requireAuth, resolveUser } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve(__dirname, "../../uploads");

const router = express.Router();

// Express 4 doesn't catch errors from async handlers: without this, one bad request
// would stop the whole server. Errors go to the handler in app.js instead.
for (const method of ["get", "post", "patch", "delete"]) {
  const register = router[method].bind(router);
  router[method] = (routePath, ...handlers) =>
    register(
      routePath,
      ...handlers.map((handler) => (req, res, next) => {
        try {
          return Promise.resolve(handler(req, res, next)).catch(next);
        } catch (err) {
          return next(err);
        }
      })
    );
}

// AI calls and photo uploads cost money, so each visitor gets a fair share
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "That's a lot of AI edits. Please wait a few minutes and try again." },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many photos at once. Please wait a few minutes and try again." },
});

// Slows down guessing of phone numbers and PINs. Only wrong answers count, because
// many guests may share one Wi-Fi address at a venue.
const guestLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  // Counted per invitation, so one guest's typos can't block others on the same network
  keyGenerator: (req) => `${req.ip}|${req.params.token || "event"}`,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode < 400 && !res.locals.wrongCode,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many tries. Please wait a few minutes and try again." },
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

// Every screen reads designData.fields, so a design without it must never be stored
function isValidDesign(designData) {
  return (
    isPlainObject(designData) &&
    isPlainObject(designData.fields) &&
    (designData.schedule === undefined || Array.isArray(designData.schedule))
  );
}

const INVALID_DESIGN = { success: false, message: "This invitation design is not valid." };
const SAMPLE_EVENT_ID = "evt-rahul-priya";

// --- Plans: what each account may use ---
function planForUser(userId) {
  const user = store.users.find((u) => u.id === userId);
  const planId = user?.subscription?.plan || "free";
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[0];
}

// Guests each invitation may still take on its owner's plan
function guestSlotsLeft(event) {
  const used = store.guests.filter((g) => g.eventId === event.id).length;
  return Math.max(0, planForUser(event.ownerId).guestLimit - used);
}

function guestLimitResponse(res, event, extra = "") {
  const plan = planForUser(event.ownerId);
  return res.status(403).json({
    success: false,
    code: "GUEST_LIMIT",
    message: `The ${plan.name} plan allows ${plan.guestLimit} guests per invitation.${extra} Upgrade your plan to add more.`,
  });
}

// Gives the user a paid plan. Safe to call twice for the same order.
function applyPaidPlan(user, plan, orderId, paymentId) {
  if (user.subscription?.lastOrderId === orderId && user.subscription?.plan === plan.id) return false;
  user.subscription = {
    plan: plan.id,
    expiresAt: null,
    updatedAt: new Date().toISOString(),
    lastOrderId: orderId,
    lastPaymentId: paymentId,
  };
  persistStore();
  return true;
}
const EVENT_TYPES = ["wedding", "engagement", "birthday", "reception", "housewarming", "other"];

const EVENT_FIELD_CHECKS = {
  title: (v) => typeof v === "string",
  eventType: (v) => EVENT_TYPES.includes(v),
  designData: isValidDesign,
  venue: isPlainObject,
  eventDate: (v) => typeof v === "string",
  status: (v) => v === "draft" || v === "published",
  hosts: isPlainObject,
  accessMode: (v) => v === "private" || v === "public",
  privateLockEnabled: (v) => typeof v === "boolean",
  privatePin: (v) => typeof v === "string" && v.length <= 8,
};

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

function findOwnedEvent(eventId, userId) {
  return store.events.find((e) => e.id === eventId && e.ownerId === userId) || null;
}

function findOwnedGuest(guestId, userId) {
  const guest = store.guests.find((g) => g.id === guestId);
  if (!guest) return null;
  const event = findOwnedEvent(guest.eventId, userId);
  if (!event) return null;
  return { guest, event };
}

function normalizePhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function makeUniqueSlug(baseText, ownEventId = null) {
  const base =
    String(baseText || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "event";
  let candidate = base;
  let n = 2;
  while (store.events.some((e) => e.slug === candidate && e.id !== ownEventId)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
}

// Keeps the countdown / calendar date in step with the date printed on the card
function syncEventDateWithCard(event, previousFields = {}) {
  const fields = event.designData?.fields || {};
  if (
    fields.dateLabel === previousFields.dateLabel &&
    fields.timeLabel === previousFields.timeLabel
  ) {
    return;
  }
  event.eventDate = parseEventDate(fields.dateLabel, fields.timeLabel) || event.eventDate;
}

function makeUniquePassCode(guest) {
  const shortTag =
    guest.name
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 4)
      .toUpperCase() || "VIP";
  let code;
  do {
    code = `IC-${shortTag}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  } while (store.guests.some((g) => g.eventId === guest.eventId && g.rsvp?.passCode === code));
  return code;
}

// --- Auth ---
const MIN_PASSWORD_LENGTH = 8;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Stricter limit for endpoints that guess passwords or send email
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please wait a few minutes and try again." },
});

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified === true,
    subscription: user.subscription,
  };
}

function webBaseUrl(req) {
  const configured = process.env.PUBLIC_WEB_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") return `${req.protocol}://${req.get("host")}`;
  return "http://localhost:5173";
}

// Stores only a hash of the one-time token, so a leaked database can't be used to reset passwords
function issueOneTimeToken(user, hashField, expiresField, ttlMs) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  user[hashField] = hashToken(rawToken);
  user[expiresField] = new Date(Date.now() + ttlMs).toISOString();
  return rawToken;
}

function findUserByOneTimeToken(rawToken, hashField, expiresField) {
  if (!rawToken || typeof rawToken !== "string") return null;
  const tokenHash = hashToken(rawToken);
  const user = store.users.find((u) => u[hashField] && u[hashField] === tokenHash);
  if (!user) return null;
  if (!user[expiresField] || new Date(user[expiresField]).getTime() < Date.now()) return null;
  return user;
}

async function sendVerificationLink(req, user) {
  const rawToken = issueOneTimeToken(user, "emailVerifyTokenHash", "emailVerifyExpiresAt", VERIFY_TOKEN_TTL_MS);
  persistStore();
  const link = `${webBaseUrl(req)}/verify-email?token=${rawToken}`;
  try {
    await sendVerificationEmail(user, link);
  } catch (err) {
    console.error("[InviteCraft Mail] Verification email failed:", err.message);
  }
}

router.post("/auth/register", authLimiter, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Name, email, and password are required." });
  }
  if (String(password).length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ success: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const passwordHash = await bcrypt.hash(String(password), 10);
  // Checked after hashing, so two sign-ups at the same moment can't both pass
  const exists = store.users.find((u) => u.email === normalizedEmail);
  if (exists) {
    return res.status(409).json({ success: false, message: "An account with this email already exists." });
  }

  const user = {
    id: `user-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    emailVerified: false,
    role: "user",
    subscription: { plan: "free", expiresAt: null },
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  persistStore();
  await sendVerificationLink(req, user);

  const token = signAccessToken(user);
  return res.status(201).json({ success: true, token, user: toPublicUser(user) });
});

router.post("/auth/login", authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = store.users.find((u) => u.email === normalizedEmail);

  if (!user || (user.id === DEMO_USER_ID && !demoAccountEnabled())) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  const valid = await bcrypt.compare(String(password || ""), user.passwordHash);
  if (!valid) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  const token = signAccessToken(user);
  return res.json({ success: true, token, user: toPublicUser(user) });
});

// Always answers the same way, so nobody can use it to find out which emails have accounts
router.post("/auth/forgot-password", authLimiter, async (req, res) => {
  const normalizedEmail = String(req.body?.email || "").toLowerCase().trim();
  const user = normalizedEmail ? store.users.find((u) => u.email === normalizedEmail) : null;

  if (user) {
    const rawToken = issueOneTimeToken(user, "passwordResetTokenHash", "passwordResetExpiresAt", RESET_TOKEN_TTL_MS);
    persistStore();
    const link = `${webBaseUrl(req)}/reset-password?token=${rawToken}`;
    try {
      await sendPasswordResetEmail(user, link);
    } catch (err) {
      console.error("[InviteCraft Mail] Password reset email failed:", err.message);
    }
  }

  return res.json({
    success: true,
    message: "If an account exists for that email, we've sent a link to reset the password.",
  });
});

router.post("/auth/reset-password", authLimiter, async (req, res) => {
  const { token, password } = req.body || {};
  if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ success: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
  }

  const user = findUserByOneTimeToken(token, "passwordResetTokenHash", "passwordResetExpiresAt");
  if (!user) {
    return res.status(400).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "This reset link is invalid or has expired. Please request a new one.",
    });
  }

  user.passwordHash = await bcrypt.hash(String(password), 10);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  // Opening the emailed link proves they own the address
  user.emailVerified = true;
  // Sign out every other device that was using the old password
  user.passwordChangedAt = new Date().toISOString();
  persistStore();

  const accessToken = signAccessToken(user);
  return res.json({ success: true, token: accessToken, user: toPublicUser(user) });
});

router.post("/auth/verify-email", authLimiter, (req, res) => {
  const user = findUserByOneTimeToken(req.body?.token, "emailVerifyTokenHash", "emailVerifyExpiresAt");
  if (!user) {
    return res.status(400).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "This confirmation link is invalid or has expired. Sign in to get a new one.",
    });
  }

  user.emailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpiresAt = null;
  persistStore();
  return res.json({ success: true, user: toPublicUser(user) });
});

router.post("/auth/resend-verification", authLimiter, requireAuth, async (req, res) => {
  const user = store.users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  if (user.emailVerified === true) {
    return res.json({ success: true, alreadyVerified: true, user: toPublicUser(user) });
  }
  await sendVerificationLink(req, user);
  return res.json({ success: true, message: `We've sent a new confirmation link to ${user.email}.` });
});

router.get("/users/me", requireAuth, (req, res) => {
  const user = store.users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  return res.json({ success: true, user: toPublicUser(user) });
});

// --- Billing & Plan Upgrades (Razorpay + Sandbox UPI) ---
router.get("/billing/plans", (req, res) => {
  return res.json({
    success: true,
    mode: process.env.RAZORPAY_KEY_ID?.trim() ? "razorpay" : "sandbox",
    plans: SUBSCRIPTION_PLANS,
  });
});

router.post("/billing/create-order", resolveUser, async (req, res) => {
  try {
    const order = await createCheckoutOrder(req.body?.planId, req.user.sub);
    return res.json({ success: true, ...order });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
});

router.post("/billing/verify", resolveUser, async (req, res) => {
  const { planId, orderId, paymentId = "pay_upi_sandbox", signature = "" } = req.body || {};
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId && p.priceInr > 0);
  if (!plan) {
    return res.status(400).json({ success: false, message: "Invalid subscription plan." });
  }

  if (!verifyCheckoutSignature({ orderId, paymentId, signature })) {
    return res.status(400).json({ success: false, message: "Payment signature verification failed." });
  }

  const user = store.users.find((u) => u.id === req.user.sub);
  if (!user) {
    return res.status(404).json({ success: false, message: "User account not found." });
  }

  let orderMatches;
  try {
    orderMatches = await orderMatchesPurchase({ orderId, userId: user.id, plan });
  } catch (err) {
    console.error("[InviteCraft Billing] Order check failed:", err.message);
    return res.status(502).json({ success: false, message: "We couldn't confirm the payment yet. Please try again in a minute." });
  }
  if (!orderMatches) {
    return res.status(400).json({ success: false, message: "This payment is for a different plan or account." });
  }

  applyPaidPlan(user, plan, orderId, paymentId);

  const token = signAccessToken(user);
  return res.json({
    success: true,
    token,
    user: toPublicUser(user),
    message: `Upgraded to ${plan.name}!`,
  });
});

// Razorpay calls this when an order is paid, so the plan is given even if the buyer
// closed the page before the browser could confirm. Set the same secret in the Razorpay
// dashboard (Settings > Webhooks, event "order.paid") and in RAZORPAY_WEBHOOK_SECRET.
router.post("/billing/webhook", (req, res) => {
  if (!verifyWebhookSignature(req.rawBody, req.get("x-razorpay-signature"))) {
    return res.status(400).json({ success: false, message: "Invalid signature." });
  }
  if (req.body?.event !== "order.paid") return res.json({ success: true, ignored: true });

  const order = req.body.payload?.order?.entity || {};
  const paymentId = req.body.payload?.payment?.entity?.id || "";
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === order.notes?.planId && p.priceInr > 0);
  const user = store.users.find((u) => u.id === order.notes?.userId);
  if (!plan || !user || order.amount !== plan.priceInr * 100) {
    console.error(`[InviteCraft Billing] Paid order ${order.id} doesn't match a plan or user.`);
    return res.json({ success: true, ignored: true });
  }
  if (applyPaidPlan(user, plan, order.id, paymentId)) {
    console.log(`[InviteCraft Billing] ${plan.id} plan given to ${user.id} from webhook (order ${order.id}).`);
  }
  return res.json({ success: true });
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

// --- Events (Scoped per User) ---
function aiLimiterForPrompts(req, res, next) {
  return String(req.body?.prompt || "").trim() ? aiLimiter(req, res, next) : next();
}

router.get("/events", resolveUser, (req, res) => {
  const ownedEvents = store.events.filter((evt) => evt.ownerId === req.user.sub);
  const ownedIds = new Set(ownedEvents.map((e) => e.id));
  const enriched = ownedEvents.map((evt) => ({
    ...evt,
    photos: evt.photos || [],
    stats: computeEventStats(evt.id),
  }));
  const guests = store.guests.filter((g) => ownedIds.has(g.eventId));
  return res.json({ success: true, events: enriched, guests });
});

router.post("/events", resolveUser, aiLimiterForPrompts, async (req, res) => {
  const {
    title,
    eventType,
    templateId = "tpl-royal-wedding",
    prompt = "",
    designData,
    venue,
    eventDate,
  } = req.body || {};

  if (designData && !isValidDesign(designData)) return res.status(400).json(INVALID_DESIGN);

  const template = STARTER_TEMPLATES.find((t) => t.id === templateId) || STARTER_TEMPLATES[0];
  if (template.tier === "premium" && !planForUser(req.user.sub).premiumTemplates) {
    return res.status(403).json({
      success: false,
      code: "UPGRADE_REQUIRED",
      message: "This design is part of a paid plan. Upgrade to use it.",
    });
  }
  let resolvedDesign = designData
    ? JSON.parse(JSON.stringify(designData))
    : JSON.parse(JSON.stringify(template.designData));

  let aiProvider = "none";
  if (prompt && String(prompt).trim()) {
    const aiResult = await generateOrEditWithAi(resolvedDesign, String(prompt));
    resolvedDesign = aiResult.designData;
    aiProvider = aiResult.provider;
  }

  const category = EVENT_TYPES.includes(eventType) ? eventType : template.category;
  const resolvedTitle =
    (typeof title === "string" && title.trim()) ||
    `${resolvedDesign.fields.headline} — ${category[0].toUpperCase()}${category.slice(1)}`;
  const event = {
    id: `evt-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    slug: makeUniqueSlug(resolvedDesign.fields.headline || resolvedTitle),
    ownerId: req.user.sub,
    eventType: category,
    title: resolvedTitle,
    accessMode: req.body?.accessMode === "public" ? "public" : "private",
    privateLockEnabled: Boolean(req.body?.privateLockEnabled),
    privatePin: String(req.body?.privatePin || "").slice(0, 8),
    hosts: { primaryName: "", secondaryName: "" },
    eventDate:
      (typeof eventDate === "string" && eventDate) ||
      parseEventDate(resolvedDesign.fields.dateLabel, resolvedDesign.fields.timeLabel) ||
      "2027-05-20T19:00:00+05:30",
    venue: isPlainObject(venue) ? venue : {
      name: resolvedDesign.fields.venueName,
      address: resolvedDesign.fields.venueAddress,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${resolvedDesign.fields.venueName} ${resolvedDesign.fields.venueAddress}`
      )}`,
    },
    templateId: template.id,
    designData: resolvedDesign,
    photos: [],
    status: "draft",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.events.unshift(event);
  persistStore();
  return res.status(201).json({
    success: true,
    aiProvider,
    event: { ...event, stats: computeEventStats(event.id) },
  });
});

router.get("/events/:id", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  const guests = store.guests.filter((g) => g.eventId === event.id);
  return res.json({
    success: true,
    event: { ...event, photos: event.photos || [], stats: computeEventStats(event.id) },
    guests,
  });
});

router.patch("/events/:id", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const allowed = [
    "title",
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
    const value = req.body?.[key];
    if (value !== undefined && !EVENT_FIELD_CHECKS[key](value)) {
      return res.status(400).json({ success: false, message: `The value for "${key}" is not valid.` });
    }
  }
  const previousFields = { ...(event.designData?.fields || {}) };
  for (const key of allowed) {
    if (req.body && req.body[key] !== undefined) {
      event[key] = req.body[key];
    }
  }

  if (req.body?.slug) {
    event.slug = makeUniqueSlug(req.body.slug, event.id);
  }
  if (req.body?.eventDate === undefined) {
    syncEventDateWithCard(event, previousFields);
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

router.delete("/events/:id", resolveUser, (req, res) => {
  const idx = store.events.findIndex((e) => e.id === req.params.id && e.ownerId === req.user.sub);
  if (idx === -1) return res.status(404).json({ success: false, message: "Event not found" });
  store.events.splice(idx, 1);
  store.guests = store.guests.filter((g) => g.eventId !== req.params.id);
  store.links = store.links.filter((l) => l.eventId !== req.params.id);
  persistStore();
  return res.json({ success: true });
});

// --- Host Photo Wall Moderation ---
router.delete("/events/:id/photos/:photoId", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const target = (event.photos || []).find((p) => p.id === req.params.photoId);
  event.photos = (event.photos || []).filter((p) => p.id !== req.params.photoId);
  if (target?.url?.startsWith("/uploads/")) {
    const filePath = path.join(UPLOADS_DIR, path.basename(target.url));
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {}
    }
  }

  event.updatedAt = new Date().toISOString();
  persistStore();
  return res.json({ success: true, photos: event.photos });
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

router.get("/events/:id/guests", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  const guests = store.guests.filter((g) => g.eventId === event.id);
  return res.json({ success: true, guests });
});

router.post("/events/:id/guests", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const { name, phone = "", email = "", plusOneAllowed = true, group = "general" } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: "Guest name is required." });
  }
  if (guestSlotsLeft(event) < 1) return guestLimitResponse(res, event);

  const guest = createGuestRecord(event.id, { name, phone, email, plusOneAllowed, group });
  persistStore();
  return res.status(201).json({ success: true, guest });
});

router.post("/events/:id/guests/import", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  const items = (Array.isArray(req.body?.guests) ? req.body.guests : []).filter(
    (item) => item && item.name && String(item.name).trim()
  );
  const slots = guestSlotsLeft(event);
  if (items.length > slots) {
    return guestLimitResponse(res, event, ` You can add ${slots} more, and this list has ${items.length}.`);
  }
  const created = items.map((item) => createGuestRecord(event.id, item));
  persistStore();
  return res.status(201).json({ success: true, guests: created });
});

router.patch("/guests/:guestId", resolveUser, (req, res) => {
  const match = findOwnedGuest(req.params.guestId, req.user.sub);
  if (!match) return res.status(404).json({ success: false, message: "Guest not found" });
  const { guest } = match;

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

router.post("/events/:id/checkin", resolveUser, (req, res) => {
  const event = findOwnedEvent(req.params.id, req.user.sub);
  if (!event) {
    return res.status(404).json({ success: false, status: "INVALID", message: "Event not found." });
  }
  const eventId = event.id;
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

router.post("/guests/:guestId/reset-checkin", resolveUser, (req, res) => {
  const match = findOwnedGuest(req.params.guestId, req.user.sub);
  if (!match) return res.status(404).json({ success: false, message: "Guest not found" });
  const { guest } = match;
  guest.checkedIn = false;
  guest.checkedInAt = null;
  persistStore();
  return res.json({ success: true, guest });
});

router.post("/guests/:guestId/regenerate", resolveUser, (req, res) => {
  const match = findOwnedGuest(req.params.guestId, req.user.sub);
  if (!match) return res.status(404).json({ success: false, message: "Guest not found" });
  const { guest } = match;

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

router.post("/public/events/:slug/access", guestLookupLimiter, (req, res) => {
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

  const existingGuest = store.guests.find(
    (g) =>
      g.eventId === event.id && normalizePhone(g.phone) === normalized
  );

  if (existingGuest?.status === "revoked") {
    return res.status(403).json({
      success: false,
      code: "REVOKED",
      message: "This invitation is no longer active. Please contact the host.",
    });
  }

  if (existingGuest) {
    return res.json({
      success: true,
      matched: true,
      token: existingGuest.token,
      guestName: existingGuest.name,
      verifyCode: normalized.slice(-4),
    });
  }

  if ((event.accessMode || "private") === "private") {
    return res.status(403).json({
      success: false,
      code: "NOT_INVITED",
      message:
        "This is a private invite-only event. Your phone number is not on the guest list — please contact the host.",
    });
  }

  if (guestSlotsLeft(event) < 1) {
    return res.status(403).json({
      success: false,
      code: "GUEST_LIST_FULL",
      message: "This guest list is full. Please contact the host.",
    });
  }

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

// --- AI Design Generator & Editing Assistant ---
router.post("/ai/generate", resolveUser, aiLimiter, async (req, res) => {
  const { templateId = "tpl-royal-wedding", prompt = "", designData } = req.body || {};
  if (!String(prompt || "").trim()) {
    return res.status(400).json({ success: false, message: "prompt is required." });
  }
  if (designData && !isValidDesign(designData)) return res.status(400).json(INVALID_DESIGN);

  const template = STARTER_TEMPLATES.find((t) => t.id === templateId) || STARTER_TEMPLATES[0];
  const base = designData
    ? JSON.parse(JSON.stringify(designData))
    : JSON.parse(JSON.stringify(template.designData));

  const { designData: generated, provider } = await generateOrEditWithAi(base, prompt);
  return res.json({
    success: true,
    designData: generated,
    aiProvider: provider,
    summary: `Generated design (${provider}) for: "${prompt}"`,
  });
});

router.post("/ai/edit", resolveUser, aiLimiter, async (req, res) => {
  const { designData, prompt, eventId } = req.body || {};
  if (!designData || !prompt) {
    return res.status(400).json({ success: false, message: "designData and prompt are required." });
  }
  if (!isValidDesign(designData)) return res.status(400).json(INVALID_DESIGN);

  const { designData: updated, provider } = await generateOrEditWithAi(designData, prompt);
  if (eventId) {
    const event = findOwnedEvent(eventId, req.user.sub);
    if (event) {
      const previousFields = event.designData?.fields;
      event.designData = updated;
      syncEventDateWithCard(event, previousFields);
      event.updatedAt = new Date().toISOString();
      persistStore();
    }
  }

  return res.json({
    success: true,
    designData: updated,
    aiProvider: provider,
    summary: `Applied AI styling (${provider}) for: "${prompt}"`,
  });
});

// --- Public Personalized Invitation, RSVP & Photo Wall (No Login Required) ---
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

router.get("/public/invites/:token", guestLookupLimiter, (req, res) => {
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

  const suppliedCode = String(req.query.verify || "");
  if (event.privateLockEnabled && !isCodeValidForGuest(event, guest, suppliedCode)) {
    if (suppliedCode) res.locals.wrongCode = true;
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

  const wishes = store.guests
    .filter((g) => g.eventId === event.id && g.rsvp?.message && g.rsvp.message.trim())
    .slice(0, 8)
    .map((g) => ({
      name: g.name.split(" ")[0],
      status: g.rsvp.status,
      message: g.rsvp.message,
    }));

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
      photos: event.photos || [],
      viewCount: link.viewCount,
    },
  });
});

router.post("/public/invites/:token/verify", guestLookupLimiter, (req, res) => {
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

router.post("/public/invites/:token/rsvp", guestLookupLimiter, (req, res) => {
  const tokenHash = hashToken(req.params.token);
  const link = store.links.find((l) => l.tokenHash === tokenHash && l.status === "active");
  if (!link) {
    return res.status(404).json({ success: false, message: "Invitation link is invalid or revoked." });
  }

  const event = store.events.find((e) => e.id === link.eventId);
  const guest = store.guests.find((g) => g.id === link.guestId);
  if (!event || !guest || guest.status === "revoked") {
    return res.status(404).json({ success: false, message: "Guest not found." });
  }
  if (event.privateLockEnabled && !isCodeValidForGuest(event, guest, req.body?.verify)) {
    return res.status(403).json({ success: false, message: "Please unlock this invitation first." });
  }

  const { status, guestCount = 1, message = "" } = req.body || {};
  if (!["accepted", "maybe", "declined"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid RSVP status." });
  }

  const maxSeats = guest.plusOneAllowed ? 10 : 1;

  guest.rsvp = {
    status,
    guestCount: Math.max(1, Math.min(maxSeats, Number(guestCount) || 1)),
    message:
      event.id === SAMPLE_EVENT_ID && !demoAccountEnabled() ? "" : String(message).slice(0, 300),
    respondedAt: new Date().toISOString(),
    passCode:
      status === "accepted"
        ? guest.rsvp?.passCode || makeUniquePassCode(guest)
        : null,
  };

  persistStore();
  return res.json({ success: true, rsvp: guest.rsvp });
});

router.post("/public/invites/:token/photos", uploadLimiter, async (req, res) => {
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
  if (event.privateLockEnabled && !isCodeValidForGuest(event, guest, req.body?.verify)) {
    return res.status(403).json({ success: false, message: "Please unlock this invitation first." });
  }

  // Nobody moderates the sample invitation linked from the public home page
  if (event.id === SAMPLE_EVENT_ID && !demoAccountEnabled()) {
    return res.status(403).json({ success: false, message: "Photos are turned off on the sample invitation." });
  }

  try {
    const saved = await storeImageDataUrl(req.body?.dataUrl, "wall", UPLOADS_DIR);
    const photo = {
      id: `pht-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      url: saved.url,
      caption: String(req.body?.caption || "").trim().slice(0, 140),
      guestName: guest.name.split(" ")[0],
      createdAt: new Date().toISOString(),
    };
    event.photos = [photo, ...(event.photos || [])].slice(0, 60);
    event.updatedAt = new Date().toISOString();
    persistStore();
    return res.status(201).json({ success: true, photo, photos: event.photos });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, message: err.message });
  }
});

// --- Media Uploads (Couple Photo / Crest) ---
router.post("/uploads/image", resolveUser, uploadLimiter, async (req, res) => {
  try {
    const saved = await storeImageDataUrl(req.body?.dataUrl, "couple", UPLOADS_DIR);
    return res.status(201).json({
      success: true,
      url: saved.url,
      filename: saved.filename,
      provider: saved.provider,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, message: err.message });
  }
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
