import mongoose from "mongoose";

const guestSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    plusOneAllowed: { type: Boolean, default: true },
    rsvp: {
      status: { type: String, enum: ["pending", "accepted", "declined", "maybe"], default: "pending" },
      guestCount: { type: Number, default: 1, min: 1, max: 10 },
      message: { type: String, default: "" },
      respondedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const Guest = mongoose.models.Guest || mongoose.model("Guest", guestSchema);
