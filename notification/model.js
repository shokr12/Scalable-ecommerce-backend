import mongoose from "mongoose";

const notificationSchema = mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  recipient: { type: String, required: true },
  type: { type: String, required: true, enum: ["email", "sms"] },
  status: { type: String, required: true, enum: ["sent", "failed"], default: "sent" },
  subject: { type: String },
  body: { type: String, required: true },
  error: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export const Notification = mongoose.model("Notification", notificationSchema);
