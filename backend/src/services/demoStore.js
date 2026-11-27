import bcrypt from "bcryptjs";
import { STARTER_TEMPLATES } from "../../../packages/design-engine/index.js";
import { hashToken } from "../utils/tokens.js";

const demoPasswordHash = bcrypt.hashSync("demo1234", 8);

const seededWedding = STARTER_TEMPLATES[0];
const seededReception = STARTER_TEMPLATES[1];

export const demoStore = {
  users: [
    {
      id: "user-demo-1",
      name: "Priya Deshmukh",
      email: "priya@invitecraft.in",
      passwordHash: demoPasswordHash,
      role: "user",
      subscription: { plan: "premium", expiresAt: null },
      createdAt: new Date().toISOString(),
    },
  ],
  events: [
    {
      id: "evt-rahul-priya",
      ownerId: "user-demo-1",
      eventType: "wedding",
      title: "Rahul & Priya Wedding",
      hosts: { primaryName: "Rahul", secondaryName: "Priya" },
      eventDate: "2027-02-15T19:00:00+05:30",
      venue: {
        name: "The Royal Palace Gardens",
        address: "Koregaon Park, Pune, Maharashtra",
        latitude: 18.5362,
        longitude: 73.8939,
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Koregaon+Park+Pune",
      },
      templateId: seededWedding.id,
      designData: JSON.parse(JSON.stringify(seededWedding.designData)),
      status: "published",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "evt-starlight-sangeet",
      ownerId: "user-demo-1",
      eventType: "reception",
      title: "Aarav & Meera Sangeet",
      hosts: { primaryName: "Aarav", secondaryName: "Meera" },
      eventDate: "2027-11-22T20:00:00+05:30",
      venue: {
        name: "Taj West End Ballroom",
        address: "Race Course Road, Bengaluru",
        latitude: 12.9844,
        longitude: 77.5847,
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Taj+West+End+Bengaluru",
      },
      templateId: seededReception.id,
      designData: JSON.parse(JSON.stringify(seededReception.designData)),
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  guests: [
    {
      id: "gst-amit",
      eventId: "evt-rahul-priya",
      name: "Amit Kulkarni",
      phone: "+91 98220 11223",
      email: "amit@example.com",
      plusOneAllowed: true,
      shared: true,
      token: "amit7f82a9c1d5e84b",
      rsvp: { status: "accepted", guestCount: 2, message: "Can't wait to celebrate with you both!", respondedAt: new Date().toISOString() },
    },
    {
      id: "gst-sneha",
      eventId: "evt-rahul-priya",
      name: "Sneha Joshi",
      phone: "+91 98230 44556",
      email: "sneha@example.com",
      plusOneAllowed: true,
      shared: true,
      token: "sneha9b31c4e2a7f01d",
      rsvp: { status: "pending", guestCount: 1, message: "", respondedAt: null },
    },
    {
      id: "gst-rohit",
      eventId: "evt-rahul-priya",
      name: "Rohit Patil",
      phone: "+91 97650 88990",
      email: "rohit@example.com",
      plusOneAllowed: true,
      shared: false,
      token: "rohit3d10f8b6c2a94e",
      rsvp: { status: "maybe", guestCount: 1, message: "Checking flight tickets from Delhi!", respondedAt: new Date().toISOString() },
    },
    {
      id: "gst-anjali",
      eventId: "evt-rahul-priya",
      name: "Anjali Nair",
      phone: "+91 98900 77665",
      email: "anjali@example.com",
      plusOneAllowed: false,
      shared: true,
      token: "anjali5c84e1d9b0f27a",
      rsvp: { status: "declined", guestCount: 1, message: "Sending lots of love from Singapore!", respondedAt: new Date().toISOString() },
    },
  ],
  links: [],
};

// Populate hashed invitation links for seeded guests
for (const guest of demoStore.guests) {
  demoStore.links.push({
    id: `lnk-${guest.id}`,
    eventId: guest.eventId,
    guestId: guest.id,
    tokenHash: hashToken(guest.token),
    status: "active",
    viewCount: guest.shared ? 3 : 0,
    lastViewedAt: guest.shared ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
  });
}
