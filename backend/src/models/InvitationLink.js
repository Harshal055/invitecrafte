import mongoose from "mongoose";

const invitationLinkSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    eventId: { type: String, required: true, index: true },
    guestId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
    expiresAt: { type: Date, default: null },
    lastViewedAt: { type: String, default: null },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const InvitationLink =
  mongoose.models.InvitationLink || mongoose.model("InvitationLink", invitationLinkSchema);
