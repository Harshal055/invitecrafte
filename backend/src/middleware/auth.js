import { verifyAccessToken } from "../utils/tokens.js";
import { store } from "../services/dataService.js";

// Verifies the token and rejects sign-ins made before the user's last password change
function readSession(token) {
  const payload = verifyAccessToken(token);
  const user = store.users.find((u) => u.id === payload.sub);
  if (user?.passwordChangedAt && payload.iat) {
    const changedAtSeconds = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
    if (payload.iat < changedAtSeconds) throw new Error("Session ended by password change");
  }
  return payload;
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  try {
    req.user = readSession(token);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

export function resolveUser(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (token) {
    try {
      req.user = readSession(token);
      return next();
    } catch {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
  }

  if (process.env.STRICT_AUTH === "true") {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  req.user = { sub: "user-demo-1", email: "priya@invitecraft.in", role: "user" };
  return next();
}
