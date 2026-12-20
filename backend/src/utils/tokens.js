import crypto from "crypto";
import jwt from "jsonwebtoken";

const DEFAULT_DEV_SECRET = "invitecraft-dev-secret-change-in-production";
const JWT_SECRET = process.env.JWT_SECRET?.trim() || DEFAULT_DEV_SECRET;

if (process.env.NODE_ENV === "production" && JWT_SECRET === DEFAULT_DEV_SECRET) {
  throw new Error(
    "[InviteCraft Auth] JWT_SECRET must be set to a private value in production."
  );
}

// The demo account's password is public, so it only works outside production
export const DEMO_USER_ID = "user-demo-1";
export function demoAccountEnabled() {
  return process.env.NODE_ENV !== "production";
}

export function generateInviteToken() {
  return crypto.randomBytes(16).toString("hex");
}

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id || user._id), email: user.email, role: user.role || "user" },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
