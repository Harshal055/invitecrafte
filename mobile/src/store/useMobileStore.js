import { create } from "zustand";
import {
  STARTER_TEMPLATES,
  applyAiDesignInstruction,
} from "../../../packages/design-engine";
import { mobileApi } from "../services/api";

const saveTimers = new Map();

function randomToken() {
  const chars = "abcdef0123456789";
  let out = "";
  for (let i = 0; i < 16; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const useMobileStore = create((set, get) => ({
  user: {
    name: "Priya Deshmukh",
    email: "priya@invitecraft.in",
    plan: "Premium",
  },
  templates: STARTER_TEMPLATES,
  events: [
    {
      id: "evt-rahul-priya",
      eventType: "wedding",
      title: "Rahul & Priya Wedding",
      status: "published",
      venue: {
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Koregaon+Park+Pune",
      },
      designData: JSON.parse(JSON.stringify(STARTER_TEMPLATES[0].designData)),
    },
  ],
  guests: [],
  syncStatus: "idle",

  syncFromServer: async () => {
    try {
      const data = await mobileApi.listEvents();
      set({
        events: data.events || [],
        guests: data.guests || [],
        syncStatus: "synced",
      });
    } catch {
      set({ syncStatus: "offline" });
    }
  },

  createFromTemplate: async (templateId, prompt = "") => {
    try {
      const data = await mobileApi.createEvent({ templateId, prompt });
      set((s) => ({ events: [data.event, ...s.events], syncStatus: "synced" }));
      return data.event;
    } catch {
      const tpl = get().templates.find((t) => t.id === templateId) || get().templates[0];
      let designData = JSON.parse(JSON.stringify(tpl.designData));
      if (prompt.trim()) {
        designData = applyAiDesignInstruction(designData, prompt);
      }
      const newEvt = {
        id: `evt-${Date.now()}`,
        eventType: tpl.category,
        title: `${designData.fields.headline} Invite`,
        status: "draft",
        venue: {
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            designData.fields.venueName
          )}`,
        },
        designData,
      };
      set((s) => ({ events: [newEvt, ...s.events], syncStatus: "offline" }));
      return newEvt;
    }
  },

  updateDesign: (eventId, updater) => {
    let updatedDesign = null;
    set((s) => ({
      syncStatus: "saving",
      events: s.events.map((evt) => {
        if (evt.id !== eventId) return evt;
        const copy = JSON.parse(JSON.stringify(evt.designData));
        updatedDesign = updater(copy);
        return { ...evt, designData: updatedDesign };
      }),
    }));

    if (!updatedDesign) return;
    clearTimeout(saveTimers.get(eventId));
    saveTimers.set(
      eventId,
      setTimeout(async () => {
        try {
          await mobileApi.updateEvent(eventId, { designData: updatedDesign });
          set({ syncStatus: "synced" });
        } catch {
          set({ syncStatus: "offline" });
        }
      }, 400)
    );
  },

  applyAiPrompt: async (eventId, prompt) => {
    const evt = get().events.find((e) => e.id === eventId);
    if (!evt) return;
    set({ syncStatus: "saving" });
    try {
      const data = await mobileApi.aiEdit({
        eventId,
        designData: evt.designData,
        prompt,
      });
      set((s) => ({
        syncStatus: "synced",
        events: s.events.map((e) =>
          e.id === eventId ? { ...e, designData: data.designData } : e
        ),
      }));
    } catch {
      get().updateDesign(eventId, (d) => applyAiDesignInstruction(d, prompt));
    }
  },

  addGuest: async (eventId, name, phone = "") => {
    try {
      const data = await mobileApi.addGuest(eventId, { name, phone });
      set((s) => ({ guests: [data.guest, ...s.guests], syncStatus: "synced" }));
      return data.guest;
    } catch {
      const guest = {
        id: `gst-${Date.now()}`,
        eventId,
        name: name.trim(),
        phone: phone.trim(),
        token: randomToken(),
        shared: false,
        rsvp: { status: "pending", guestCount: 1 },
      };
      set((s) => ({ guests: [guest, ...s.guests], syncStatus: "offline" }));
      return guest;
    }
  },

  markShared: async (guestId) => {
    set((s) => ({
      guests: s.guests.map((g) => (g.id === guestId ? { ...g, shared: true } : g)),
    }));
    try {
      await mobileApi.updateGuest(guestId, { shared: true });
    } catch {}
  },

  setEventAccessMode: async (eventId, accessMode) => {
    set((s) => ({
      events: s.events.map((e) => (e.id === eventId ? { ...e, accessMode } : e)),
    }));
    try {
      await mobileApi.updateEvent(eventId, { accessMode });
    } catch {}
  },
}));
