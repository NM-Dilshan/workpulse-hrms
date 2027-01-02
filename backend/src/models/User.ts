import { Schema, model } from "mongoose";
import { z } from "zod";
import { roles, type Role } from "../constants/domain";
function employee(this: { role: Role }) {
  return this.role === "EMPLOYEE";
}
function redact(_: unknown, data: Record<string, unknown>) {
  delete data.passwordHash;
}
const schema = new Schema(
  {
    employeeId: {
      type: String,
      trim: true,
      uppercase: true,
      required: employee,
      set: (value: string | null) => value?.trim() || undefined,
    },
    fullName: {
      type: String,
      trim: true,
      required: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
      maxlength: 254,
      validate: (value: string) => z.email().safeParse(value).success,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: /^\$2[aby]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/,
    },
    phone: {
      type: String,
      trim: true,
      required: employee,
      validate: (v: string) =>
        /^\+?[\d ()-]+$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, "")),
    },
    department: {
      type: String,
      trim: true,
      maxlength: 100,
      required: employee,
    },
    designation: {
      type: String,
      trim: true,
      maxlength: 100,
      required: employee,
    },
    role: { type: String, enum: roles, required: true, default: "EMPLOYEE" },
    isActive: { type: Boolean, default: true, required: true },
    mustChangePassword: { type: Boolean, default: employee, required: true },
    passwordChangedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    deactivatedAt: { type: Date, default: null },
    deactivatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    tokenVersion: {
      type: Number,
      min: 0,
      validate: Number.isSafeInteger,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: true,
    strict: "throw",
    toJSON: { transform: redact },
    toObject: { transform: redact },
  },
);
schema.index(
  { employeeId: 1 },
  {
    unique: true,
    partialFilterExpression: { employeeId: { $type: "string" } },
  },
);
schema.index({ role: 1, isActive: 1 });
schema.index({ role: 1, createdAt: -1, _id: -1 });
export const User = model("User", schema, "users");
