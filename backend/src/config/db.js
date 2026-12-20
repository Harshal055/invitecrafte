import mongoose from "mongoose";

export let dbConnected = false;

// On hosts like Render the local disk is wiped on every deploy, so production
// must keep data in MongoDB. Set ALLOW_EPHEMERAL_STORAGE=true to opt out
// (for example when running the production build on your own computer).
export function persistentStorageRequired() {
  return (
    process.env.NODE_ENV === "production" && process.env.ALLOW_EPHEMERAL_STORAGE !== "true"
  );
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    if (persistentStorageRequired()) {
      throw new Error(
        "[InviteCraft DB] MONGODB_URI is required in production. Data saved to the server disk is lost on every deploy."
      );
    }
    console.log("[InviteCraft DB] No MONGODB_URI configured — running with in-memory demo store.");
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri);
    dbConnected = true;
    console.log("[InviteCraft DB] Connected to MongoDB.");
    return true;
  } catch (err) {
    if (persistentStorageRequired()) {
      throw new Error(`[InviteCraft DB] MongoDB connection failed in production: ${err.message}`);
    }
    console.error("[InviteCraft DB] MongoDB connection failed, falling back to in-memory store:", err.message);
    dbConnected = false;
    return false;
  }
}
