import { create } from "zustand";
import {
  STARTER_TEMPLATES,
  applyAiDesignInstruction,
} from "../../../packages/design-engine";
import { mobileApi, setMobileAuthToken } from "../services/api";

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
    plan: "premium",
  },
  selectedEventId: null,
  templates: STARTER_TEMPLATES,
  events: [
    {
      id: "evt-rahul-priya",
      eventType: "wedding",
      title: "Rahul & Priya Wedding",
      status: "published",
      photos: [],
      venue: {
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Koregaon+Park+Pune",
      },
      designData: JSON.parse(JSON.stringify(STARTER_TEMPLATES[0].designData)),
    },
  ],
  guests: [],
  syncStatus: "idle",

  setSelectedEventId: (eventId) => set({ selectedEventId: eventId }),

  loginWithApi: async ({ email, password }) => {
    const data = await mobileApi.login({ email, password });
    setMobileAuthToken(data.token);
    set({
      user: {
        ...data.user,
        plan: data.user.subscription?.plan || "free",
      },
      selectedEventId: null,
    });
    await get().syncFromServer();
    return data.user;
  },

  registerWithApi: async ({ name, email, password }) => {
    const data = await mobileApi.register({ name, email, password });
    setMobileAuthToken(data.token);
    set({
      user: {
        ...data.user,
        plan: data.user.subscription?.plan || "free",
      },
      selectedEventId: null,
    });
    await get().syncFromServer();
    return data.user;
  },

  logout: () => {
    setMobileAuthToken(null);
    set({
      user: {
        name: "Priya Deshmukh",
        email: "priya@invitecraft.in",
        plan: "premium",
      },
      selectedEventId: null,
      events: [],
      guests: [],
      syncStatus: "idle",
    });
  },

  upgradePlan: async (planId) => {
    const order = await mobileApi.createBillingOrder(planId);
    if (order.mode !== "sandbox") {
      throw new Error("Please upgrade on the InviteCraft website. Payments are not available in the app yet.");
    }
    const verified = await mobileApi.verifyBillingPayment({
      planId,
      orderId: order.orderId,
      paymentId: `pay_mob_${Date.now()}`,
    });
    if (verified.token) setMobileAuthToken(verified.token);
    set({
      user: {
        ...verified.user,
        plan: verified.user.subscription?.plan || planId,
      },
    });
    return verified;
  },

  syncFromServer: async () => {
    try {
      const data = await mobileApi.listEvents();
      const list = data.events || [];
      set((s) => ({
        events: list,
        guests: data.guests || [],
        selectedEventId:
          s.selectedEventId && list.some((e) => e.id === s.selectedEventId)
            ? s.selectedEventId
            : list[0]?.id || null,
        syncStatus: "synced",
      }));
    } catch {
      set({ syncStatus: "offline" });
    }
  },

  createFromTemplate: async (templateId, prompt = "") => {
    try {
      const data = await mobileApi.createEvent({ templateId, prompt });
      set((s) => ({
        events: [data.event, ...s.events],
        selectedEventId: data.event.id,
        syncStatus: "synced",
      }));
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
        photos: [],
        venue: {
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            designData.fields.venueName
          )}`,
        },
        designData,
      };
      set((s) => ({
        events: [newEvt, ...s.events],
        selectedEventId: newEvt.id,
        syncStatus: "offline",
      }));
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

  addGuest: async (eventId, name, phone = "", group = "general") => {
    try {
      const data = await mobileApi.addGuest(eventId, { name, phone, group });
      set((s) => ({ guests: [data.guest, ...s.guests], syncStatus: "synced" }));
      return data.guest;
    } catch {
      const guest = {
        id: `gst-${Date.now()}`,
        eventId,
        name: name.trim(),
        phone: phone.trim(),
        group,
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

  deleteEventPhoto: async (eventId, photoId) => {
    set((s) => ({
      events: s.events.map((e) =>
        e.id === eventId
          ? { ...e, photos: (e.photos || []).filter((p) => p.id !== photoId) }
          : e
      ),
    }));
    try {
      await mobileApi.deleteEventPhoto(eventId, photoId);
    } catch {}
  },
}));
