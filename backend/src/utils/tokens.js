import crypto from "crypto";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "invitecraft-dev-secret-change-in-production";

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
