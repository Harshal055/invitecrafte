export const API_ORIGIN =
  import.meta.env.VITE_API_URL ||
  `http://${typeof window !== "undefined" ? window.location.hostname : "localhost"}:8081`;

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
    throw new Error(data.message || `API error (${res.status})`);
  }
  return data;
}

export const inviteApi = {
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  listEvents: () => request("/events"),
  createEvent: (body) => request("/events", { method: "POST", body: JSON.stringify(body) }),
  getEvent: (id) => request(`/events/${id}`),
  updateEvent: (id, body) => request(`/events/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  addGuest: (eventId, body) => request(`/events/${eventId}/guests`, { method: "POST", body: JSON.stringify(body) }),
  importGuests: (eventId, guests) =>
    request(`/events/${eventId}/guests/import`, { method: "POST", body: JSON.stringify({ guests }) }),
  updateGuest: (guestId, body) => request(`/guests/${guestId}`, { method: "PATCH", body: JSON.stringify(body) }),
  regenerateGuestLink: (guestId) => request(`/guests/${guestId}/regenerate`, { method: "POST" }),
  checkInGuest: async (eventId, code) => {
    const res = await fetch(`${API_BASE}/events/${eventId}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    return { httpStatus: res.status, ...data };
  },
  resetCheckIn: (guestId) => request(`/guests/${guestId}/reset-checkin`, { method: "POST" }),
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
};
