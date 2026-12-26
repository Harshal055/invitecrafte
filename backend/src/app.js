import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import apiRoutes from "./routes/api.js";
import { dbConnected } from "./config/db.js";
import { store } from "./services/dataService.js";
import { imageKitConfigured } from "./services/mediaService.js";
import {
  getOgMetaForPath,
  injectOgTagsIntoHtml,
  renderShareRedirectHtml,
} from "./utils/ogHtml.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve(__dirname, "../uploads");
const WEB_DIST_DIR = path.resolve(__dirname, "../../web/dist");
const WEB_INDEX_HTML = path.join(WEB_DIST_DIR, "index.html");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Hosts such as Render terminate HTTPS at one proxy in front of the app
if (isProduction) app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(
  express.json({
    limit: "6mb",
    // Payment webhooks are checked against the exact bytes Razorpay sent
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/api/v1/billing/webhook")) req.rawBody = buf;
    },
  })
);

app.use("/uploads", express.static(UPLOADS_DIR));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", limiter);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "InviteCraft API is running!",
    storage: dbConnected ? "mongodb" : "persistent-json",
    aiMode: process.env.GEMINI_API_KEY?.trim() ? "gemini" : "rule-engine",
    billingMode: process.env.RAZORPAY_KEY_ID?.trim() ? "razorpay" : "sandbox",
    mediaStorage: imageKitConfigured() ? "imagekit" : "local-disk",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/v1/public/og-meta", (req, res) => {
  const origin = `${req.protocol}://${req.get("host")}`;
  const meta = getOgMetaForPath(String(req.query.path || ""), store, origin);
  return res.json({ success: true, meta });
});

app.use("/api/v1", apiRoutes);

// Crawler-friendly short share links (/s/i/:token and /s/e/:slug)
app.get(["/s/i/:token", "/s/e/:slug"], (req, res) => {
  const apiOrigin = `${req.protocol}://${req.get("host")}`;
  const webBase = (
    process.env.PUBLIC_WEB_URL || (isProduction ? apiOrigin : "http://localhost:5173")
  ).replace(/\/$/, "");
  const meta = getOgMetaForPath(req.path, store, apiOrigin);
  const targetPath = meta?.targetPath || req.path.replace(/^\/s/, "");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.send(renderShareRedirectHtml(meta, `${webBase}${targetPath}`));
});

// Production single-server SPA static serving + dynamic Open Graph injection
if (fs.existsSync(WEB_INDEX_HTML)) {
  app.use(express.static(WEB_DIST_DIR, { index: false }));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
      return next();
    }
    const origin = `${req.protocol}://${req.get("host")}`;
    const rawHtml = fs.readFileSync(WEB_INDEX_HTML, "utf8");
    const meta = getOgMetaForPath(req.path, store, origin) || {
      title: "InviteCraft — AI-Powered Digital Invitations",
      description: "Craft luxury animated invitations personalized for every guest.",
      image: `${origin}/og-card.svg`,
    };
    const finalHtml = injectOgTagsIntoHtml(rawHtml, {
      ...meta,
      image: meta.image || `${origin}/og-card.svg`,
    }, `${origin}${req.originalUrl}`);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(finalHtml);
  });
}

// Unexpected errors: log the detail, tell the visitor something simple
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(`[InviteCraft API] ${req.method} ${req.path} failed:`, err);
  const message =
    status === 413
      ? "That file is too large."
      : status < 500
      ? "The request wasn't valid."
      : "Something went wrong. Please try again.";
  return res.status(status).json({ success: false, message });
});

export default app;
