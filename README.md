# InviteCraft

AI-powered digital invitation platform for **PC Web (React + Vite)**, **Mobile (React Native + Expo)**, and a **Shared Backend (Node.js + Express + MongoDB)**.

## Project Structure

```text
InviteCraft/
├── web/                 # PC & Responsive Web Application (React + Vite + Tailwind CSS)
├── mobile/              # Android & iOS Mobile Application (React Native + Expo Router)
├── backend/             # Shared REST API (Express + Mongoose + JWT + SHA-256 Token Links)
└── packages/
    ├── design-engine/   # Shared JSON design schema, 6 templates, 5 themes, AI edits, WhatsApp links
    ├── shared-types/    # Brand tokens (Warm White, Deep Violet, Champagne Gold) & domain constants
    └── api-client/      # Shared API endpoint contracts & HTTP client
```

## Quick Start

Open separate PowerShell terminals from `InviteCraft/`:

### 1. PC Web App
```powershell
cd web
npm install
npm run dev
```
Open `http://localhost:5173`.

- Creator Dashboard: `/dashboard`
- Template Gallery & AI Generator: `/templates`
- Simple PC Template Editor: `/editor/evt-rahul-priya`
- Guest Management & WhatsApp Links: `/events/evt-rahul-priya/share`
- Personalized Public Guest Invitation (no login): `/i/amit7f82a9c1d5e84b`

### 2. Shared Backend API
```powershell
cd backend
npm install
npm run dev
```
Health check: `http://localhost:8081/api/health`

> Without `MONGODB_URI` in `backend/.env`, the API automatically starts with a seeded in-memory demo store. Copy `backend/.env.example` to `backend/.env` and add your MongoDB Atlas URI when ready.

### 3. Mobile App (Expo)
```powershell
cd mobile
npm install
npx expo start
```
Scan the QR code in Expo Go (Android / iOS) or press `a` / `i`.
