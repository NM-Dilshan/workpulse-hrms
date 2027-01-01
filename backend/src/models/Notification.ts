import { Schema, model } from "mongoose";
import { notificationTypes } from "../constants/domain";
const schema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    type: { type: String, enum: notificationTypes, required: true },
    attendance: {
      type: Schema.Types.ObjectId,
      ref: "Attendance",
      default: null,
    },
    isRead: { type: Boolean, default: false, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true, strict: "throw" },
);
schema.pre("validate", function () {
  if (this.isRead !== Boolean(this.readAt))
    this.invalidate("readAt", "Read timestamp must match read status");
});
schema.index({ recipient: 1, isRead: 1, createdAt: -1 });
export const Notification = model("Notification", schema, "notifications");
