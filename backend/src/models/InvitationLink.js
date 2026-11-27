import mongoose from "mongoose";

const invitationLinkSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    guestId: { type: mongoose.Schema.Types.ObjectId, ref: "Guest", required: true, index: true },
    // Security: store only the SHA-256 hash of the cryptographically random token
    tokenHash: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
    expiresAt: { type: Date, default: null },
    lastViewedAt: { type: Date, default: null },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const InvitationLink =
  mongoose.models.InvitationLink || mongoose.model("InvitationLink", invitationLinkSchema);
