import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    _id: { type: String, required: true },
    sequence: {
      type: Number,
      min: 0,
      validate: Number.isSafeInteger,
      required: true,
    },
  },
  { versionKey: false },
);
export const Counter = model("Counter", schema, "counters");
