// In production Express serves this app and the API from the same origin
export const API_ORIGIN =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? `http://${window.location.hostname}:8081` : window.location.origin);

export const API_BASE = `${API_ORIGIN}/api/v1`;

export function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

export function getQrSvgUrl(data) {
  return `${API_BASE}/public/qr.svg?data=${encodeURIComponent(data)}`;
}

async function request(path, options = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("invitecraft_token") : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/")) {
      if (token) {
        window.dispatchEvent(new Event("invitecraft:session-expired"));
      } else {
        // The server requires sign-in (STRICT_AUTH) and this visitor has none
        window.dispatchEvent(
          new CustomEvent("invitecraft:auth-required", {
            detail: { method: (options.method || "GET").toUpperCase() },
          })
        );
      }
    }
    const err = new Error(data.message || `API error (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export const inviteApi = {
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  forgotPassword: (email) =>
    request("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (body) => request("/auth/reset-password", { method: "POST", body: JSON.stringify(body) }),
  verifyEmail: (token) => request("/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) }),
  resendVerification: () => request("/auth/resend-verification", { method: "POST" }),
  getBillingPlans: () => request("/billing/plans"),
  createBillingOrder: (planId) =>
    request("/billing/create-order", { method: "POST", body: JSON.stringify({ planId }) }),
  verifyBillingPayment: (body) =>
    request("/billing/verify", { method: "POST", body: JSON.stringify(body) }),
  listEvents: () => request("/events"),
  createEvent: (body) => request("/events", { method: "POST", body: JSON.stringify(body) }),
  getEvent: (id) => request(`/events/${id}`),
  updateEvent: (id, body) => request(`/events/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteEvent: (id) => request(`/events/${id}`, { method: "DELETE" }),
  deleteEventPhoto: (eventId, photoId) =>
    request(`/events/${eventId}/photos/${photoId}`, { method: "DELETE" }),
  addGuest: (eventId, body) => request(`/events/${eventId}/guests`, { method: "POST", body: JSON.stringify(body) }),
  importGuests: (eventId, guests) =>
    request(`/events/${eventId}/guests/import`, { method: "POST", body: JSON.stringify({ guests }) }),
  updateGuest: (guestId, body) => request(`/guests/${guestId}`, { method: "PATCH", body: JSON.stringify(body) }),
  regenerateGuestLink: (guestId) => request(`/guests/${guestId}/regenerate`, { method: "POST" }),
  checkInGuest: async (eventId, code) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("invitecraft_token") : null;
    const res = await fetch(`${API_BASE}/events/${eventId}/checkin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    return { httpStatus: res.status, ...data };
  },
  resetCheckIn: (guestId) => request(`/guests/${guestId}/reset-checkin`, { method: "POST" }),
  aiGenerate: (body) => request("/ai/generate", { method: "POST", body: JSON.stringify(body) }),
  aiEdit: (body) => request("/ai/edit", { method: "POST", body: JSON.stringify(body) }),
  uploadImage: (dataUrl) =>
    request("/uploads/image", { method: "POST", body: JSON.stringify({ dataUrl }) }),
  getPublicEvent: (slug) => request(`/public/events/${encodeURIComponent(slug)}`),
  accessPublicEvent: (slug, body) =>
    request(`/public/events/${encodeURIComponent(slug)}/access`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getPublicInvite: (token, verifyCode = "") =>
    request(
      `/public/invites/${token}${verifyCode ? `?verify=${encodeURIComponent(verifyCode)}` : ""}`
    ),
  verifyPublicInvite: (token, code) =>
    request(`/public/invites/${token}/verify`, { method: "POST", body: JSON.stringify({ code }) }),
  submitPublicRsvp: (token, body) =>
    request(`/public/invites/${token}/rsvp`, { method: "POST", body: JSON.stringify(body) }),
  uploadGuestPhoto: (token, body) =>
    request(`/public/invites/${token}/photos`, { method: "POST", body: JSON.stringify(body) }),
};
