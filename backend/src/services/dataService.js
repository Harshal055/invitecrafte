import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import { STARTER_TEMPLATES } from "../../../packages/design-engine/index.js";
import { demoAccountEnabled, hashToken } from "../utils/tokens.js";
import { dbConnected, persistentStorageRequired } from "../config/db.js";
import { User } from "../models/User.js";
import { Event } from "../models/Event.js";
import { Guest } from "../models/Guest.js";
import { InvitationLink } from "../models/InvitationLink.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, "../../data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createInitialSeed() {
  const demoPasswordHash = bcrypt.hashSync("demo1234", 8);
  const withDemoAccount = demoAccountEnabled();
  const seededWedding = STARTER_TEMPLATES[0];
  const seededReception = STARTER_TEMPLATES[1];

  const guests = [
    {
      id: "gst-amit",
      eventId: "evt-rahul-priya",
      name: "Amit Kulkarni",
      phone: "+91 98220 11223",
      email: "amit@example.com",
      plusOneAllowed: true,
      shared: true,
      token: "amit7f82a9c1d5e84b",
      group: "vip",
      status: "active",
      checkedIn: false,
      checkedInAt: null,
      viewCount: 4,
      lastViewedAt: new Date().toISOString(),
      rsvp: {
        status: "accepted",
        guestCount: 2,
        message: "Can't wait to celebrate with you both! Wishing you endless happiness.",
        respondedAt: new Date().toISOString(),
        passCode: "IC-AMIT-01",
      },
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
      group: "family",
      status: "active",
      checkedIn: false,
      checkedInAt: null,
      viewCount: 2,
      lastViewedAt: new Date().toISOString(),
      rsvp: { status: "pending", guestCount: 1, message: "", respondedAt: null, passCode: null },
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
      group: "friends",
      status: "active",
      checkedIn: false,
      checkedInAt: null,
      viewCount: 0,
      lastViewedAt: null,
      rsvp: {
        status: "maybe",
        guestCount: 1,
        message: "Checking flight tickets from Delhi!",
        respondedAt: new Date().toISOString(),
        passCode: null,
      },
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
      group: "general",
      status: "active",
      checkedIn: false,
      checkedInAt: null,
      viewCount: 3,
      lastViewedAt: new Date().toISOString(),
      rsvp: {
        status: "declined",
        guestCount: 1,
        message: "Sending lots of love from Singapore!",
        respondedAt: new Date().toISOString(),
        passCode: null,
      },
    },
  ];

  const links = guests.map((guest) => ({
    id: `lnk-${guest.id}`,
    eventId: guest.eventId,
    guestId: guest.id,
    tokenHash: hashToken(guest.token),
    status: guest.status,
    viewCount: guest.viewCount,
    lastViewedAt: guest.lastViewedAt,
    createdAt: new Date().toISOString(),
  }));

  return {
    // The sample invitation on the home page is always created; its sign-in is not
    users: !withDemoAccount ? [] : [
      {
        id: "user-demo-1",
        name: "Priya Deshmukh",
        email: "priya@invitecraft.in",
        passwordHash: demoPasswordHash,
        emailVerified: true,
        role: "user",
        subscription: { plan: "premium", expiresAt: null },
        createdAt: new Date().toISOString(),
      },
    ],
    events: [
      {
        id: "evt-rahul-priya",
        slug: "rahul-priya",
        ownerId: "user-demo-1",
        eventType: "wedding",
        title: "Rahul & Priya Wedding",
        accessMode: "private",
        privateLockEnabled: false,
        privatePin: "2027",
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
        photos: [],
        status: "published",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "evt-starlight-sangeet",
        slug: "aarav-meera-sangeet",
        ownerId: "user-demo-1",
        eventType: "reception",
        title: "Aarav & Meera Sangeet",
        accessMode: "public",
        privateLockEnabled: false,
        privatePin: "",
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
        photos: [],
        status: "draft",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    guests,
    links,
  };
}

function stripMongoFields(doc) {
  const { _id, __v, ...rest } = doc;
  return rest;
}

// What MongoDB holds for each collection, as far as this process knows (id -> JSON).
// Only records that changed here are written, and only records this process knew about
// and then removed are deleted. Another server using the same database (a deploy
// overlapping the old one, for example) can therefore never wipe records we haven't seen.
const COLLECTIONS = [
  { key: "users", Model: User },
  { key: "events", Model: Event },
  { key: "guests", Model: Guest },
  { key: "links", Model: InvitationLink },
];
const syncedState = new Map(COLLECTIONS.map(({ key }) => [key, new Map()]));

function rememberSynced(key, items) {
  syncedState.set(key, new Map(items.map((item) => [item.id, JSON.stringify(item)])));
}

function upsertOp(item) {
  return {
    updateOne: { filter: { id: item.id }, update: { $set: stripMongoFields(item) }, upsert: true },
  };
}

async function syncCollection(key, Model, items = []) {
  const known = syncedState.get(key);
  const current = new Map(items.filter((i) => i.id).map((item) => [item.id, JSON.stringify(item)]));
  const changed = [...current].filter(([id, json]) => known.get(id) !== json);
  const removedIds = [...known.keys()].filter((id) => !current.has(id));

  if (changed.length > 0) {
    const ops = changed.map(([, json]) => upsertOp(JSON.parse(json)));
    try {
      await Model.bulkWrite(ops, { ordered: false });
      for (const [id, json] of changed) known.set(id, json);
    } catch {
      // One bad record must not stop everyone else's data from being saved
      for (let n = 0; n < changed.length; n += 1) {
        const [id, json] = changed[n];
        try {
          await Model.bulkWrite([ops[n]]);
          known.set(id, json);
        } catch (err) {
          console.error(`[InviteCraft DB] Could not save ${key}/${id}:`, err.message);
        }
      }
    }
  }
  if (removedIds.length > 0) {
    await Model.deleteMany({ id: { $in: removedIds } });
    for (const id of removedIds) known.delete(id);
  }
}

async function syncStoreToMongo(data) {
  if (!dbConnected) return;
  for (const { key, Model } of COLLECTIONS) {
    try {
      await syncCollection(key, Model, data[key]);
    } catch (err) {
      console.error(`[InviteCraft DB] MongoDB sync error (${key}):`, err.message);
    }
  }
}

// Saves run one at a time, so an older save can't land on top of a newer one
let activeSync = null;
let syncAgain = false;

function queueMongoSync(data) {
  if (activeSync) {
    syncAgain = true;
    return activeSync;
  }
  activeSync = (async () => {
    do {
      syncAgain = false;
      await syncStoreToMongo(data);
    } while (syncAgain);
  })().finally(() => {
    activeSync = null;
  });
  return activeSync;
}

// Waits for unsaved changes to reach MongoDB (used when the server is shutting down)
export async function flushStore() {
  if (dbConnected) await queueMongoSync(store);
}

function loadStore() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      if (parsed && Array.isArray(parsed.events) && Array.isArray(parsed.guests)) {
        let migrated = false;
        for (const evt of parsed.events) {
          if (!evt.ownerId) {
            evt.ownerId = "user-demo-1";
            migrated = true;
          }
          if (!Array.isArray(evt.photos)) {
            evt.photos = [];
            migrated = true;
          }
          if (!evt.slug) {
            evt.slug =
              evt.id === "evt-rahul-priya"
                ? "rahul-priya"
                : evt.id === "evt-starlight-sangeet"
                ? "aarav-meera-sangeet"
                : String(evt.title || evt.id)
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "");
            migrated = true;
          }
          if (!evt.accessMode) {
            evt.accessMode = "private";
            migrated = true;
          }
          if (typeof evt.privateLockEnabled !== "boolean") {
            evt.privateLockEnabled = false;
            migrated = true;
          }
          if (evt.privatePin === undefined) {
            evt.privatePin = "2027";
            migrated = true;
          }
          if (evt.id === "evt-rahul-priya" && Array.isArray(evt.designData?.schedule)) {
            if (!evt.designData.schedule.some((s) => s.audience === "vip")) {
              evt.designData.schedule = evt.designData.schedule.map((s) => ({
                ...s,
                audience: s.name.toLowerCase().includes("mehendi") ? "family" : s.audience || "all",
              }));
              evt.designData.schedule.push({
                name: "Private VIP After-Party",
                time: "15 Feb · 11:30 PM",
                location: "Skyline Rooftop Lounge",
                audience: "vip",
              });
              migrated = true;
            }
          }
        }
        for (const g of parsed.guests) {
          if (!g.group) {
            g.group =
              g.id === "gst-amit"
                ? "vip"
                : g.id === "gst-sneha"
                ? "family"
                : g.id === "gst-rohit"
                ? "friends"
                : "general";
            migrated = true;
          }
          if (typeof g.checkedIn !== "boolean") {
            g.checkedIn = false;
            g.checkedInAt = null;
            migrated = true;
          }
        }
        if (migrated) persistStore(parsed);
        return parsed;
      }
    }
  } catch (err) {
    console.warn("[InviteCraft DB] Failed to read db.json, reseeding:", err.message);
  }
  const seed = createInitialSeed();
  persistStore(seed);
  return seed;
}

export function persistStore(data = store) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("[InviteCraft DB] Failed to persist db.json:", err.message);
  }
  if (dbConnected) {
    queueMongoSync(data);
  }
}

export const store = loadStore();

export async function hydrateFromMongoIfConnected() {
  if (!dbConnected) return;
  try {
    const [users, events, guests, links] = await Promise.all([
      User.find().lean(),
      Event.find().lean(),
      Guest.find().lean(),
      InvitationLink.find().lean(),
    ]);
    if (users.length > 0 || events.length > 0) {
      store.users = users.map(stripMongoFields);
      store.events = events.map(stripMongoFields);
      store.guests = guests.map(stripMongoFields);
      store.links = links.map(stripMongoFields);
      for (const { key } of COLLECTIONS) rememberSynced(key, store[key]);
      console.log(`[InviteCraft DB] Hydrated ${store.events.length} events from MongoDB.`);
    } else {
      await queueMongoSync(store);
      console.log("[InviteCraft DB] Seeded empty MongoDB cluster with initial demo data.");
    }
  } catch (err) {
    // Running on without the real data would show people empty accounts
    if (persistentStorageRequired()) {
      throw new Error(`[InviteCraft DB] Could not load data from MongoDB: ${err.message}`);
    }
    console.error("[InviteCraft DB] MongoDB hydration warning:", err.message);
  }
}
