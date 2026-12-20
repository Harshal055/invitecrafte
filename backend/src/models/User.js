import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    emailVerified: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, default: null },
    emailVerifyExpiresAt: { type: String, default: null },
    passwordResetTokenHash: { type: String, default: null },
    passwordResetExpiresAt: { type: String, default: null },
    // Sign-ins issued before this time stop working (set when the password changes)
    passwordChangedAt: { type: String, default: null },
    profileImage: { type: String, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    subscription: {
      plan: { type: String, enum: ["free", "basic", "premium", "wedding"], default: "free" },
      expiresAt: { type: Date, default: null },
      // Kept so a payment can be traced later
      updatedAt: { type: String, default: null },
      lastOrderId: { type: String, default: null },
      lastPaymentId: { type: String, default: null },
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
