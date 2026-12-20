import Constants from "expo-constants";
import { Platform } from "react-native";

function resolveDevHost() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    "";
  if (hostUri) {
    return hostUri.split(":")[0];
  }
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return window.location.hostname || "localhost";
  }
  return "192.168.1.42";
}

export const BACKEND_HOST = resolveDevHost();
export const API_ORIGIN = `http://${BACKEND_HOST}:8081`;
export const API_BASE = `${API_ORIGIN}/api/v1`;
export const PUBLIC_WEB_ORIGIN = `http://${BACKEND_HOST}:5173`;

export function resolveMobileAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

let mobileAuthToken = null;

export function setMobileAuthToken(token) {
  mobileAuthToken = token || null;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(mobileAuthToken ? { Authorization: `Bearer ${mobileAuthToken}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `API error (${res.status})`);
  }
  return data;
}

export const mobileApi = {
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  createBillingOrder: (planId) =>
    request("/billing/create-order", { method: "POST", body: JSON.stringify({ planId }) }),
  verifyBillingPayment: (body) =>
    request("/billing/verify", { method: "POST", body: JSON.stringify(body) }),
  listEvents: () => request("/events"),
  createEvent: (body) => request("/events", { method: "POST", body: JSON.stringify(body) }),
  updateEvent: (id, body) => request(`/events/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteEvent: (id) => request(`/events/${id}`, { method: "DELETE" }),
  deleteEventPhoto: (eventId, photoId) =>
    request(`/events/${eventId}/photos/${photoId}`, { method: "DELETE" }),
  aiEdit: (body) => request("/ai/edit", { method: "POST", body: JSON.stringify(body) }),
  addGuest: (eventId, body) =>
    request(`/events/${eventId}/guests`, { method: "POST", body: JSON.stringify(body) }),
  updateGuest: (guestId, body) =>
    request(`/guests/${guestId}`, { method: "PATCH", body: JSON.stringify(body) }),
  checkInGuest: async (eventId, code) => {
    const res = await fetch(`${API_BASE}/events/${eventId}/checkin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(mobileAuthToken ? { Authorization: `Bearer ${mobileAuthToken}` } : {}),
      },
      body: JSON.stringify({ code }),
    });
    return res.json().catch(() => ({ success: false, message: "Network error" }));
  },
};
