import mongoose from "mongoose";

const photoItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    url: { type: String, required: true },
    caption: { type: String, default: "" },
    guestName: { type: String, default: "Guest" },
    createdAt: { type: String, default: "" },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, index: true },
    ownerId: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: ["wedding", "engagement", "birthday", "reception", "housewarming", "other"],
      default: "wedding",
    },
    title: { type: String, required: true, trim: true },
    accessMode: { type: String, enum: ["private", "public"], default: "private" },
    privateLockEnabled: { type: Boolean, default: false },
    privatePin: { type: String, default: "" },
    hosts: {
      primaryName: { type: String, default: "" },
      secondaryName: { type: String, default: "" },
    },
    eventDate: { type: String, default: "" },
    venue: {
      name: { type: String, default: "" },
      address: { type: String, default: "" },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      mapsUrl: { type: String, default: "" },
    },
    templateId: { type: String, default: "tpl-royal-wedding" },
    designData: { type: mongoose.Schema.Types.Mixed, required: true },
    photos: { type: [photoItemSchema], default: [] },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);
