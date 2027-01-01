import { Schema, model } from "mongoose";
import { validTimezone } from "../utils/timezone";
const schema = new Schema(
  {
    key: {
      type: String,
      enum: ["GLOBAL"],
      default: "GLOBAL",
      unique: true,
      required: true,
    },
    officeName: { type: String, trim: true, maxlength: 150 },
    geofencingEnabled: { type: Boolean, default: false, required: true },
    latitude: { type: Number, default: null, min: -90, max: 90 },
    longitude: { type: Number, default: null, min: -180, max: 180 },
    radiusMeters: {
      type: Number,
      default: 150,
      min: 10,
      max: 10000,
      required: true,
    },
    maxAccuracyMeters: {
      type: Number,
      default: 100,
      required: true,
      validate: (n: number) => Number.isFinite(n) && n > 0,
    },
    timezone: {
      type: String,
      default: "Asia/Colombo",
      validate: validTimezone,
      required: true,
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, strict: "throw" },
);
schema.pre("validate", function () {
  if (
    this.geofencingEnabled &&
    (!this.officeName || this.latitude == null || this.longitude == null)
  )
    this.invalidate(
      "geofencingEnabled",
      "Office name and coordinates required",
    );
});
export const OfficeSettings = model("OfficeSettings", schema, "officesettings");
