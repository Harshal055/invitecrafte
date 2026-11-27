import mongoose from "mongoose";

const scheduleItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    time: { type: String, required: true },
    location: { type: String, default: "" },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventType: {
      type: String,
      enum: ["wedding", "engagement", "birthday", "reception", "housewarming", "other"],
      default: "wedding",
    },
    title: { type: String, required: true, trim: true },
    hosts: {
      primaryName: { type: String, default: "" },
      secondaryName: { type: String, default: "" },
    },
    eventDate: { type: Date, default: null },
    schedule: { type: [scheduleItemSchema], default: [] },
    venue: {
      name: { type: String, default: "" },
      address: { type: String, default: "" },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      mapsUrl: { type: String, default: "" },
    },
    templateId: { type: String, default: "tpl-royal-wedding" },
    designData: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);
