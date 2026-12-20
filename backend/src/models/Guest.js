import mongoose from "mongoose";

const guestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    eventId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    group: { type: String, enum: ["vip", "family", "friends", "general"], default: "general" },
    plusOneAllowed: { type: Boolean, default: true },
    shared: { type: Boolean, default: false },
    token: { type: String, required: true },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
    checkedIn: { type: Boolean, default: false },
    checkedInAt: { type: String, default: null },
    viewCount: { type: Number, default: 0 },
    lastViewedAt: { type: String, default: null },
    rsvp: {
      status: { type: String, enum: ["pending", "accepted", "declined", "maybe"], default: "pending" },
      guestCount: { type: Number, default: 1, min: 1, max: 10 },
      message: { type: String, default: "" },
      respondedAt: { type: String, default: null },
      passCode: { type: String, default: null },
    },
  },
  { timestamps: true }
);

export const Guest = mongoose.models.Guest || mongoose.model("Guest", guestSchema);
