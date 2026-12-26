import { create } from "zustand";
import {
  STARTER_TEMPLATES,
  applyAiDesignInstruction,
} from "@design-engine/index.js";
import { inviteApi } from "../services/api";

const saveTimers = new Map();
const pendingMeta = new Map();

function randomToken() {
  const chars = "abcdef0123456789";
  let out = "";
  for (let i = 0; i < 16; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// Visitors who haven't signed in can still make invitations. Their drafts live in
// this browser until they sign in, then move to their account.
const GUEST_USER = { id: "guest", name: "Guest", email: "", plan: "free" };
const GUEST_DRAFTS_KEY = "invitecraft_guest_drafts";

function hasToken() {
  return Boolean(localStorage.getItem("invitecraft_token"));
}

function getSavedUser() {
  try {
    const raw = localStorage.getItem("invitecraft_user");
    if (raw && hasToken()) return JSON.parse(raw);
  } catch {}
  return GUEST_USER;
}

export function loadGuestDrafts() {
  try {
    const list = JSON.parse(localStorage.getItem(GUEST_DRAFTS_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveGuestDrafts(events) {
  try {
    localStorage.setItem(GUEST_DRAFTS_KEY, JSON.stringify(events.filter((e) => e.isGuestDraft)));
    return true;
  } catch {
    return false; // storage full (usually a large photo)
  }
}

export function isGuestDraft(event) {
  return Boolean(event?.isGuestDraft);
}

function buildLocalEvent(template, customPrompt = "") {
  let designData = JSON.parse(JSON.stringify(template.designData));
  if (customPrompt.trim()) {
    designData = applyAiDesignInstruction(designData, customPrompt);
  }
  return {
    id: `evt-${Date.now()}`,
    eventType: template.category,
    title: `${designData.fields.headline} — ${template.category}`,
    eventDate: "2027-05-20T19:00:00+05:30",
    venue: {
      name: designData.fields.venueName,
      address: designData.fields.venueAddress,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${designData.fields.venueName} ${designData.fields.venueAddress}`
      )}`,
    },
    templateId: template.id,
    designData,
    status: "draft",
  };
}

export const useInviteStore = create((set, get) => ({
  user: getSavedUser(),
  isAuthenticated: hasToken(),
  templates: STARTER_TEMPLATES,
  events: [],
  guests: [],
  loading: false,
  hasLoaded: false,
  syncStatus: "idle", // "idle" | "saving" | "synced" | "offline"
  error: null,

  syncFromServer: async () => {
    if (!hasToken()) {
      set({
        events: loadGuestDrafts(),
        guests: [],
        loading: false,
        hasLoaded: true,
        syncStatus: "local",
        error: null,
      });
      return;
    }
    set({ loading: true, error: null });
    try {
      const data = await inviteApi.listEvents();
      set({
        events: data.events || [],
        guests: data.guests || [],
        loading: false,
        hasLoaded: true,
        syncStatus: "synced",
      });
    } catch (err) {
      set({ loading: false, syncStatus: "offline", error: err.message });
    }
  },

  loginWithApi: async ({ email, password }) => {
    const data = await inviteApi.login({ email, password });
    localStorage.setItem("invitecraft_token", data.token);
    localStorage.setItem("invitecraft_user", JSON.stringify({ ...data.user, plan: data.user.subscription?.plan || "Free" }));
    set({
      user: { ...data.user, plan: data.user.subscription?.plan || "Free" },
      isAuthenticated: true,
    });
    await get().claimGuestDrafts();
    await get().syncFromServer();
    return data.user;
  },

  registerWithApi: async ({ name, email, password }) => {
    const data = await inviteApi.register({ name, email, password });
    localStorage.setItem("invitecraft_token", data.token);
    localStorage.setItem("invitecraft_user", JSON.stringify({ ...data.user, plan: data.user.subscription?.plan || "Free" }));
    set({
      user: { ...data.user, plan: data.user.subscription?.plan || "Free" },
      isAuthenticated: true,
    });
    await get().claimGuestDrafts();
    await get().syncFromServer();
    return data.user;
  },

  // Signs in with the token returned after a password reset
  applyAuthResult: async ({ token, user }) => {
    const mergedUser = { ...user, plan: user.subscription?.plan || "Free" };
    localStorage.setItem("invitecraft_token", token);
    localStorage.setItem("invitecraft_user", JSON.stringify(mergedUser));
    set({ user: mergedUser, isAuthenticated: true });
    await get().claimGuestDrafts();
    await get().syncFromServer();
    return mergedUser;
  },

  // Updates the saved user after the email is confirmed, if it's the same account
  markEmailVerified: (verifiedUser) => {
    const current = get().user;
    if (!get().isAuthenticated || !verifiedUser || current?.id !== verifiedUser.id) return;
    const mergedUser = { ...current, emailVerified: true };
    localStorage.setItem("invitecraft_user", JSON.stringify(mergedUser));
    set({ user: mergedUser });
  },

  logout: () => {
    localStorage.removeItem("invitecraft_token");
    localStorage.removeItem("invitecraft_user");
    set({ isAuthenticated: false, user: GUEST_USER, events: [], guests: [] });
    get().syncFromServer();
  },

  // Old draft id -> new id on the account, so the editor can follow a draft after sign-in
  claimedDraftIds: {},

  // Saves drafts made before signing in to the new account, then clears them from the browser
  claimGuestDrafts: async () => {
    const drafts = loadGuestDrafts();
    if (drafts.length === 0) return {};
    const idMap = {};
    const left = [];
    for (const draft of drafts) {
      try {
        const designData = JSON.parse(JSON.stringify(draft.designData));
        if (designData.photoUrl?.startsWith("data:")) {
          try {
            const res = await inviteApi.uploadImage(designData.photoUrl);
            designData.photoUrl = res.url;
          } catch {
            designData.photoUrl = "";
          }
        }
        const { event } = await inviteApi.createEvent({
          title: draft.title,
          eventType: draft.eventType,
          templateId: draft.templateId,
          designData,
        });
        if (draft.status === "published") {
          await inviteApi.updateEvent(event.id, { status: "published" }).catch(() => {});
        }
        idMap[draft.id] = event.id;
      } catch {
        left.push(draft);
      }
    }
    try {
      if (left.length) localStorage.setItem(GUEST_DRAFTS_KEY, JSON.stringify(left));
      else localStorage.removeItem(GUEST_DRAFTS_KEY);
    } catch {}
    set((state) => ({ claimedDraftIds: { ...state.claimedDraftIds, ...idMap } }));
    return idMap;
  },

  createEventFromTemplate: async (templateId, customPrompt = "") => {
    if (!hasToken()) {
      const template =
        get().templates.find((t) => t.id === templateId) || get().templates[0];
      const draft = { ...buildLocalEvent(template, customPrompt), isGuestDraft: true };
      const events = [draft, ...get().events.filter((e) => e.isGuestDraft)];
      saveGuestDrafts(events);
      set({ events, syncStatus: "local", hasLoaded: true });
      return draft;
    }
    set({ syncStatus: "saving" });
    try {
      const data = await inviteApi.createEvent({ templateId, prompt: customPrompt });
      set((state) => ({
        events: [data.event, ...state.events],
        syncStatus: "synced",
      }));
      return data.event;
    } catch (err) {
      set({ syncStatus: "synced" });
      // The server said no (for example a paid design): don't fake a local copy
      if (err.status === 403) throw err;
      const template =
        get().templates.find((t) => t.id === templateId) || get().templates[0];
      const fallbackEvent = buildLocalEvent(template, customPrompt);
      set((state) => ({ events: [fallbackEvent, ...state.events], syncStatus: "offline" }));
      return fallbackEvent;
    }
  },

  updateEventDesign: (eventId, patchFn) => {
    let updatedEvent = null;
    set((state) => ({
      syncStatus: "saving",
      events: state.events.map((evt) => {
        if (evt.id !== eventId) return evt;
        const nextDesign = patchFn(JSON.parse(JSON.stringify(evt.designData)));
        updatedEvent = {
          ...evt,
          designData: nextDesign,
          venue: {
            ...(evt.venue || {}),
            name: nextDesign.fields.venueName,
            address: nextDesign.fields.venueAddress,
            mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${nextDesign.fields.venueName} ${nextDesign.fields.venueAddress}`
            )}`,
          },
          updatedAt: new Date().toISOString(),
        };
        return updatedEvent;
      }),
    }));

    if (!updatedEvent) return;
    if (updatedEvent.isGuestDraft) {
      set({ syncStatus: saveGuestDrafts(get().events) ? "local" : "local-full" });
      return;
    }
    clearTimeout(saveTimers.get(eventId));
    saveTimers.set(
      eventId,
      setTimeout(async () => {
        try {
          const { event: saved } = await inviteApi.updateEvent(eventId, {
            designData: updatedEvent.designData,
            venue: updatedEvent.venue,
          });
          // The server works out the countdown date from the card's date text
          set((state) => ({
            syncStatus: "synced",
            events: state.events.map((e) =>
              e.id === eventId ? { ...e, eventDate: saved.eventDate } : e
            ),
          }));
        } catch {
          set({ syncStatus: "offline" });
        }
      }, 350)
    );
  },

  updateEventMeta: (eventId, meta) => {
    set((state) => ({
      syncStatus: "saving",
      events: state.events.map((evt) =>
        evt.id === eventId ? { ...evt, ...meta, updatedAt: new Date().toISOString() } : evt
      ),
    }));
    if (get().events.find((e) => e.id === eventId)?.isGuestDraft) {
      set({ syncStatus: saveGuestDrafts(get().events) ? "local" : "local-full" });
      return;
    }
    // Batch quick edits (typing a title or PIN) so saves can't arrive out of order
    const key = `meta:${eventId}`;
    const pending = { ...pendingMeta.get(key), ...meta };
    pendingMeta.set(key, pending);
    clearTimeout(saveTimers.get(key));
    saveTimers.set(
      key,
      setTimeout(async () => {
        pendingMeta.delete(key);
        try {
          await inviteApi.updateEvent(eventId, pending);
          set({ syncStatus: "synced" });
        } catch {
          set({ syncStatus: "offline" });
        }
      }, 300)
    );
  },

  applyAiPromptToEvent: async (eventId, prompt) => {
    const evt = get().events.find((e) => e.id === eventId);
    if (!evt) return;
    if (evt.isGuestDraft) {
      get().updateEventDesign(eventId, (d) => applyAiDesignInstruction(d, prompt));
      return;
    }
    // The AI edit includes any unsaved typing, so a late autosave must not undo it
    clearTimeout(saveTimers.get(eventId));
    set({ syncStatus: "saving" });
    try {
      const data = await inviteApi.aiEdit({
        eventId,
        designData: evt.designData,
        prompt,
      });
      set((state) => ({
        syncStatus: "synced",
        events: state.events.map((e) =>
          e.id === eventId ? { ...e, designData: data.designData, updatedAt: new Date().toISOString() } : e
        ),
      }));
    } catch {
      get().updateEventDesign(eventId, (d) => applyAiDesignInstruction(d, prompt));
    }
  },

  addGuest: async (eventId, { name, phone = "", email = "", plusOneAllowed = true, group = "general" }) => {
    try {
      const data = await inviteApi.addGuest(eventId, { name, phone, email, plusOneAllowed, group });
      set((state) => ({ guests: [data.guest, ...state.guests], syncStatus: "synced" }));
      return data.guest;
    } catch (err) {
      if (err.status) throw err; // the server refused it, such as the plan's guest limit
      const fallbackGuest = {
        id: `gst-${Date.now()}`,
        eventId,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        group,
        plusOneAllowed,
        shared: false,
        token: randomToken(),
        status: "active",
        checkedIn: false,
        checkedInAt: null,
        viewCount: 0,
        rsvp: { status: "pending", guestCount: 1, message: "" },
      };
      set((state) => ({ guests: [fallbackGuest, ...state.guests], syncStatus: "offline" }));
      return fallbackGuest;
    }
  },

  importGuestsBulk: async (eventId, guestList) => {
    try {
      const data = await inviteApi.importGuests(eventId, guestList);
      set((state) => ({
        guests: [...(data.guests || []), ...state.guests],
        syncStatus: "synced",
      }));
    } catch (err) {
      if (err.status) throw err;
      for (const g of guestList) {
        await get().addGuest(eventId, g);
      }
    }
  },

  markGuestShared: async (guestId) => {
    set((state) => ({
      guests: state.guests.map((g) => (g.id === guestId ? { ...g, shared: true } : g)),
    }));
    try {
      await inviteApi.updateGuest(guestId, { shared: true });
    } catch {}
  },

  toggleGuestLinkStatus: async (guestId) => {
    const guest = get().guests.find((g) => g.id === guestId);
    if (!guest) return;
    const nextStatus = guest.status === "active" ? "revoked" : "active";
    set((state) => ({
      guests: state.guests.map((g) =>
        g.id === guestId ? { ...g, status: nextStatus } : g
      ),
    }));
    try {
      await inviteApi.updateGuest(guestId, { status: nextStatus });
    } catch {}
  },

  regenerateGuestLink: async (guestId) => {
    try {
      const data = await inviteApi.regenerateGuestLink(guestId);
      set((state) => ({
        guests: state.guests.map((g) => (g.id === guestId ? data.guest : g)),
        syncStatus: "synced",
      }));
      return data.guest;
    } catch {
      return null;
    }
  },

  updateGuestGroup: async (guestId, group) => {
    set((state) => ({
      guests: state.guests.map((g) => (g.id === guestId ? { ...g, group } : g)),
    }));
    try {
      await inviteApi.updateGuest(guestId, { group });
    } catch {}
  },

  resetGuestCheckIn: async (guestId) => {
    try {
      const data = await inviteApi.resetCheckIn(guestId);
      set((state) => ({
        guests: state.guests.map((g) => (g.id === guestId ? data.guest : g)),
      }));
    } catch {}
  },

  deleteEventPhoto: async (eventId, photoId) => {
    set((state) => ({
      events: state.events.map((evt) =>
        evt.id === eventId
          ? { ...evt, photos: (evt.photos || []).filter((p) => p.id !== photoId) }
          : evt
      ),
    }));
    try {
      await inviteApi.deleteEventPhoto(eventId, photoId);
    } catch {}
  },

  deleteEvent: async (eventId) => {
    const wasDraft = get().events.find((e) => e.id === eventId)?.isGuestDraft;
    set((state) => ({
      events: state.events.filter((e) => e.id !== eventId),
      guests: state.guests.filter((g) => g.eventId !== eventId),
    }));
    if (wasDraft) {
      saveGuestDrafts(get().events);
      return;
    }
    try {
      await inviteApi.deleteEvent(eventId);
    } catch {}
  },

  applySubscriptionResult: ({ user, token }) => {
    const planLabel = user?.subscription?.plan || "free";
    if (token) localStorage.setItem("invitecraft_token", token);
    const mergedUser = { ...user, plan: planLabel };
    localStorage.setItem("invitecraft_user", JSON.stringify(mergedUser));
    set({ user: mergedUser, isAuthenticated: true });
  },
}));
