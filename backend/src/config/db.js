import mongoose from "mongoose";

export let dbConnected = false;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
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
    console.error("[InviteCraft DB] MongoDB connection failed, falling back to in-memory store:", err.message);
    dbConnected = false;
    return false;
  }
}
