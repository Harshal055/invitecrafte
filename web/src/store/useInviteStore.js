import { create } from "zustand";
import {
  STARTER_TEMPLATES,
  applyAiDesignInstruction,
} from "@design-engine/index.js";
import { inviteApi } from "../services/api";

const saveTimers = new Map();

function randomToken() {
  const chars = "abcdef0123456789";
  let out = "";
  for (let i = 0; i < 16; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function getSavedUser() {
  try {
    const raw = localStorage.getItem("invitecraft_user");
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    id: "user-demo-1",
    name: "Priya Deshmukh",
    email: "priya@invitecraft.in",
    plan: "Premium",
  };
}

export const useInviteStore = create((set, get) => ({
  user: getSavedUser(),
  isAuthenticated: true,
  templates: STARTER_TEMPLATES,
  events: [],
  guests: [],
  loading: false,
  syncStatus: "idle", // "idle" | "saving" | "synced" | "offline"
  error: null,

  syncFromServer: async () => {
    set({ loading: true, error: null });
    try {
      const data = await inviteApi.listEvents();
      set({
        events: data.events || [],
        guests: data.guests || [],
        loading: false,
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
    await get().syncFromServer();
    return data.user;
  },

  logout: () => {
    localStorage.removeItem("invitecraft_token");
    set({ isAuthenticated: false });
  },

  createEventFromTemplate: async (templateId, customPrompt = "") => {
    set({ syncStatus: "saving" });
    try {
      const data = await inviteApi.createEvent({ templateId, prompt: customPrompt });
      set((state) => ({
        events: [data.event, ...state.events],
        syncStatus: "synced",
      }));
      return data.event;
    } catch {
      const template =
        get().templates.find((t) => t.id === templateId) || get().templates[0];
      let designData = JSON.parse(JSON.stringify(template.designData));
      if (customPrompt.trim()) {
        designData = applyAiDesignInstruction(designData, customPrompt);
      }
      const fallbackEvent = {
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
    clearTimeout(saveTimers.get(eventId));
    saveTimers.set(
      eventId,
      setTimeout(async () => {
        try {
          await inviteApi.updateEvent(eventId, {
            designData: updatedEvent.designData,
            venue: updatedEvent.venue,
          });
          set({ syncStatus: "synced" });
        } catch {
          set({ syncStatus: "offline" });
        }
      }, 350)
    );
  },

  updateEventMeta: async (eventId, meta) => {
    set((state) => ({
      syncStatus: "saving",
      events: state.events.map((evt) =>
        evt.id === eventId ? { ...evt, ...meta, updatedAt: new Date().toISOString() } : evt
      ),
    }));
    try {
      await inviteApi.updateEvent(eventId, meta);
      set({ syncStatus: "synced" });
    } catch {
      set({ syncStatus: "offline" });
    }
  },

  applyAiPromptToEvent: async (eventId, prompt) => {
    const evt = get().events.find((e) => e.id === eventId);
    if (!evt) return;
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
    } catch {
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
    } catch {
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
}));
