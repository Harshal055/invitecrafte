/**
 * InviteCraft Shared API Contract & HTTP Client Helpers
 */

export const API_ENDPOINTS = {
  health: "/api/health",
  auth: {
    register: "/api/v1/auth/register",
    login: "/api/v1/auth/login",
    me: "/api/v1/users/me",
  },
  templates: "/api/v1/templates",
  events: "/api/v1/events",
  eventById: (id) => `/api/v1/events/${id}`,
  eventGuests: (id) => `/api/v1/events/${id}/guests`,
  eventLinks: (id) => `/api/v1/events/${id}/links`,
  designs: "/api/v1/designs",
  designById: (id) => `/api/v1/designs/${id}`,
  ai: {
    generate: "/api/v1/ai/generate",
    edit: "/api/v1/ai/edit",
  },
  publicInvite: (token) => `/api/v1/public/invites/${token}`,
  publicRsvp: (token) => `/api/v1/public/invites/${token}/rsvp`,
};

export function createApiClient({ baseUrl = "http://localhost:8081", getToken = () => null } = {}) {
  async function request(path, options = {}) {
    const token = getToken();
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Request failed with status ${res.status}`);
    }
    return data;
  }

  return {
    health: () => request(API_ENDPOINTS.health),
    register: (body) => request(API_ENDPOINTS.auth.register, { method: "POST", body: JSON.stringify(body) }),
    login: (body) => request(API_ENDPOINTS.auth.login, { method: "POST", body: JSON.stringify(body) }),
    getMe: () => request(API_ENDPOINTS.auth.me),
    listTemplates: () => request(API_ENDPOINTS.templates),
    listEvents: () => request(API_ENDPOINTS.events),
    createEvent: (body) => request(API_ENDPOINTS.events, { method: "POST", body: JSON.stringify(body) }),
    getEvent: (id) => request(API_ENDPOINTS.eventById(id)),
    updateEvent: (id, body) => request(API_ENDPOINTS.eventById(id), { method: "PATCH", body: JSON.stringify(body) }),
    addGuest: (eventId, body) => request(API_ENDPOINTS.eventGuests(eventId), { method: "POST", body: JSON.stringify(body) }),
    listGuests: (eventId) => request(API_ENDPOINTS.eventGuests(eventId)),
    generateLinks: (eventId) => request(API_ENDPOINTS.eventLinks(eventId), { method: "POST" }),
    aiEdit: (body) => request(API_ENDPOINTS.ai.edit, { method: "POST", body: JSON.stringify(body) }),
    getPublicInvite: (token) => request(API_ENDPOINTS.publicInvite(token)),
    submitPublicRsvp: (token, body) =>
      request(API_ENDPOINTS.publicRsvp(token), { method: "POST", body: JSON.stringify(body) }),
  };
}
