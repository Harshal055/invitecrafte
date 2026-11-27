# InviteCraft — Project Handoff & Complete Context

> **For Antigravity / Developers on a new laptop:** Read this file to immediately understand the full InviteCraft architecture, everything already built, how to run all three apps, and the planned next features.

---

## 1. Product Vision & Visual Identity
**InviteCraft** is an AI-powered digital invitation creation platform built as a real cross-platform product:
- **Platforms:** PC / Responsive Web (`web/`, React + Vite + Tailwind CSS v4), Mobile Android & iOS (`mobile/`, React Native + Expo SDK 58), and ONE shared Backend (`backend/`, Node.js + Express + Mongoose / persistent JSON store).
- **Visual Identity:** Luxury AI Studio aesthetic — Warm White (`#FAF8F5`), Midnight Royal Violet (`#1B1035` / `#4C1D95`), Champagne Gold (`#C6A15B` / `#F5D08A`), modern sans-serif UI (`Plus Jakarta Sans`), elegant serif invitations (`Cormorant Garamond` / `Playfair Display`).
- **Core Technical Principle:** One unified JSON invitation document schema (`packages/design-engine/index.js`) rendered natively by both PC Web and Mobile Expo so creators can start on Phone and finish on PC, and AI edits mutate structured JSON cleanly.

---

## 2. Monorepo Folder Structure

```text
InviteCraft/
├── web/                  # PC & Guest Website (React 19 + Vite 6 + Tailwind v4 + Framer Motion + Zustand)
├── mobile/               # Mobile App (Expo SDK 58 + Expo Router + React Native 0.88 + Zustand)
├── backend/              # Shared Express API (Port 8081, bound to 0.0.0.0 for LAN access)
└── packages/
    ├── design-engine/    # 6 templates, 5 luxury themes, 3 reveal animations, music presets, sub-event ACL, WhatsApp & Calendar builders
    ├── shared-types/     # Brand tokens, event categories, RSVP constants
    └── api-client/       # Shared API endpoint definitions
```

---

## 3. Everything Already Built & Working

### A. Shared Backend (`backend/`)
- **Storage:** Automatically persists to `backend/data/db.json` out-of-the-box; Mongoose models ready for MongoDB Atlas (`User.js`, `Event.js`, `Guest.js`, `InvitationLink.js` with SHA-256 hashed tokens) once `MONGODB_URI` is set in `backend/.env`.
- **Auth:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/users/me` (bcrypt + JWT; seeded demo account: `priya@invitecraft.in` / `demo1234`).
- **Events & AI:** Full CRUD `/api/v1/events`, `POST /api/v1/ai/edit` (structured JSON restyling, theme changes, Marathi/Hindi translation, reveal style switches).
- **Media & QR:** `POST /api/v1/uploads/image` (base64 PNG/JPG/WEBP upload served at `/uploads/*`), `GET /api/v1/public/qr.svg` (scannable VIP pass QR SVG).
- **Guests, Privacy & Check-In:**
  - Individual SHA-256 tokenized links (`/api/v1/public/invites/:token`), optional **Private Lock** (last 4 digits of invited phone or Event PIN), instant **Revoke** & **Regenerate Token**.
  - Single shareable event link (`/api/v1/public/events/:slug` & `/access`):
    - **`private` mode (Invite-Only):** Guest enters phone number; backend matches guest list and blocks uninvited numbers (`403 NOT_INVITED`) with zero venue leak.
    - **`public` mode (Self-Register):** Anyone enters Name + Phone to auto-add themselves to the guest list and receive their personalized animated invite.
  - **Per-Guest Sub-Event Privacy:** Backend filters `designData.schedule` by guest tier (`vip`, `family`, `friends`, `general`) vs. sub-event audience (`all`, `family`, `vip`) before returning JSON.
  - **Venue Gate QR Check-In:** `POST /api/v1/events/:id/checkin` validates VIP pass codes / QR payloads and flags duplicate forwarded screenshots (`409 ALREADY_USED`).

### B. PC Web App (`web/`, Port `5173`, `host: true`)
- `/` — Dark Royal AI Studio Landing Page with live interactive AI prompt-to-card morphing & guest name switcher.
- `/auth` — Real JWT Login / Signup.
- `/dashboard` — Creator Studio with instant AI Quick-Create bar, live synced events, RSVP & venue arrival KPIs.
- `/templates` — Category filter + Mode 1 AI Invitation Generator.
- `/editor/:id` — 3-pane PC Studio Editor:
  - Couple Photo upload (Royal Arch / Portrait Circle / Classic Frame)
  - Mode 2 AI Editing Assistant
  - Editable Invitation Text + Sub-Event Schedule with per-event Audience selector (`Everyone`, `Family & VIP`, `VIP / Private Party Only`)
  - Entrance Animation picker (`Royal Wax-Seal Envelope`, `Velvet Curtain`, `Gold Shimmer Bloom`), Reveal Music picker, Themes, Typography, Mobile preview frame, and **1080×1512 HD PNG Export**.
- `/events/:id/share` — Private vs. Public Single-Link (`/e/:slug`) switcher, Individual Link Lock toggle, Add Guest with Tier, Bulk CSV Import, Smart Follow-Up Filters (`Not Shared`, `Viewed · No RSVP`, `Confirmed`, `Arrived`), step-by-step **WhatsApp Send Queue**, Regenerate/Revoke links.
- `/events/:id/checkin` — Live **Venue Gate QR Check-In Scanner** (camera `BarcodeDetector` + manual code input + Arrived vs. Expected bar + duplicate pass detection).
- `/e/:slug` — Branded Single-Link Phone Lookup / Self-Register Gate.
- `/i/:token` — No-login **Animated Personalized Guest Website** (optional Private Lock Gate → Wax-Seal Envelope / Velvet Curtain / Gold Bloom animation → Web Audio ambient music + mute toggle → Invitation Card → Countdown + Google Calendar → Filtered Sub-Event Schedule → Google Maps Directions → Live RSVP → Scannable VIP QR Entry Pass → Guest Wishes Wall).

### C. Mobile App (`mobile/`, Expo SDK 58, Port `8082`)
- Auto-detects PC backend LAN IP via Expo `Constants.expoConfig.hostUri` for live Phone ↔ PC sync.
- Upgraded AI Studio UI: Welcome Screen with live guest switcher & AI presets, AI Studio Home Dashboard with quick AI prompt creator, AI Create & Templates, Guests tab (with Private/Public toggle, WhatsApp share, and Venue Gate Pass Check-In), Mobile AI Magic Editor (`AI Magic / Text / Theme / Reveal`), Profile, and Guest Preview.

---

## 4. How to Run on Your New Laptop

```powershell
# 1. Clone repo
git clone https://github.com/Harshal055/invitecrafte.git
cd invitecrafte

# 2. Install dependencies (once)
npm --prefix backend install
npm --prefix web install
npm --prefix mobile install --legacy-peer-deps
```

Open 3 PowerShell terminals:

```powershell
# Terminal 1 — Shared Backend (Port 8081)
cd backend
npm run dev

# Terminal 2 — PC & Guest Web App (Port 5173)
cd web
npm run dev

# Terminal 3 — Mobile Expo App (SDK 58, Port 8082 — avoids 8081 backend conflict)
cd mobile
npx expo start --lan --port 8082
```

### Demo URLs Once Running
- PC Web Studio: `http://localhost:5173/dashboard`
- Animated Guest Reveal (VIP — sees all 4 events incl. Private After-Party): `http://localhost:5173/i/amit7f82a9c1d5e84b`
- Private Single-Link Phone Gate (try `9822011223` vs `9999900000`): `http://localhost:5173/e/rahul-priya`
- Public Single-Link Self-Register: `http://localhost:5173/e/aarav-meera-sangeet`
- Venue Gate QR Check-In (try `IC-AMIT-01` twice): `http://localhost:5173/events/evt-rahul-priya/checkin`

---

## 5. Planned Next Features
1. **Real Gemini AI Integration:** Wire `POST /api/v1/ai/generate` & `/api/v1/ai/edit` to Gemini API (`GEMINI_API_KEY`) for natural multi-language copy, custom schedules, and AI background art.
2. **MongoDB Atlas + Per-User Auth Isolation:** Connect live `MONGODB_URI`, scope creator routes by `req.user.sub`, and move photo uploads to Cloudinary.
3. **Live Event Photo Wall:** Let guests upload candid wedding/party photos from `/i/:token` into a shared couple album.
4. **Rich WhatsApp Link Previews (Open Graph) & Production Deployment:** Deploy Web → Vercel, Backend → Render/Railway, add Razorpay/UPI checkout plans (`₹99 / ₹299 / ₹599`).
