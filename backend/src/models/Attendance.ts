import { Schema, model } from "mongoose";
import { attendanceTypes, approvalStatuses } from "../constants/domain";
const location = new Schema(
  {
    latitude: { type: Number, min: -90, max: 90, required: true },
    longitude: { type: Number, min: -180, max: 180, required: true },
    accuracyMeters: { type: Number, min: 0, validate: Number.isFinite },
    distanceFromOfficeMeters: {
      type: Number,
      min: 0,
      validate: Number.isFinite,
    },
    officeRadiusMeters: {
      type: Number,
      validate: (n: number) => Number.isFinite(n) && n > 0,
    },
  },
  { _id: false, strict: "throw" },
);
const schema = new Schema(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    checkIn: { type: Date, required: true, immutable: true },
    checkOut: { type: Date, default: null },
    attendanceType: {
      type: String,
      required: true,
      enum: attendanceTypes,
      immutable: true,
    },
    approvalStatus: { type: String, required: true, enum: approvalStatuses },
    requestReason: { type: String, trim: true, maxlength: 500 },
    location: { type: location, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true, strict: "throw" },
);
schema.pre("validate", function () {
  const type = this.attendanceType;
  const request = type === "REMOTE" || type === "MANUAL";
  if (request && this.isNew && this.approvalStatus !== "PENDING")
    this.invalidate("approvalStatus", "Requests must start pending");
  if (
    !this.isNew &&
    this.isModified("approvalStatus") &&
    this.isModified("checkOut")
  )
    this.invalidate("checkOut", "Review cannot change checkout");
  if (this.checkOut && this.checkOut <= this.checkIn)
    this.invalidate("checkOut", "Checkout must follow check-in");
  if ((type === "REMOTE" || type === "OFFICE") && !this.location)
    this.invalidate("location", "Coordinates required");
  if (request && !this.requestReason)
    this.invalidate("requestReason", "Reason required");
  if (!request && this.approvalStatus !== "APPROVED")
    this.invalidate("approvalStatus", "Automatic approval required");
  const reviewed = request && this.approvalStatus !== "PENDING";
  if (
    reviewed
      ? !this.reviewedBy || !this.reviewedAt
      : this.reviewedBy || this.reviewedAt
  )
    this.invalidate("reviewedAt", "Review metadata does not match status");
  if ((this.approvalStatus === "REJECTED") !== Boolean(this.rejectionReason))
    this.invalidate("rejectionReason", "Reason required only for rejection");
});
schema.index(
  { employee: 1 },
  {
    unique: true,
    partialFilterExpression: {
      checkOut: null,
      approvalStatus: { $in: ["APPROVED", "PENDING"] },
    },
  },
);
schema.index({ employee: 1, checkIn: -1 });
schema.index({ approvalStatus: 1, checkIn: -1 });
export const Attendance = model("Attendance", schema, "attendances");
