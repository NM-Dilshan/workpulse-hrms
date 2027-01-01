import { z } from "zod";
import { env } from "./env";
const duration = z
  .string()
  .regex(/^[1-9]\d{0,5}[smhd]$/)
  .default("8h")
  .transform(
    (s) =>
      Number(s.slice(0, -1)) *
      ({ s: 1, m: 60, h: 3600, d: 86400 }[s.slice(-1)] ?? 0),
  )
  .pipe(z.int().min(60).max(86400));
const result = z
  .object({
    JWT_SECRET: z
      .string()
      .min(32)
      .max(512)
      .refine(
        (s) =>
          s === s.trim() &&
          new Set(s).size >= 12 &&
          !/(change.?me|your.?secret|password|replace.?me|0123456789abcdef|abcdefghijklmnopqrstuvwxyz)/i.test(
            s,
          ) &&
          !/^(.{1,32})\1+$/.test(s),
      ),
    JWT_EXPIRES_IN: duration,
    COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  })
  .safeParse(process.env);
if (!result.success)
  throw new Error(
    "Invalid authentication configuration: " +
      result.error.issues.map((i) => i.path.join(".")).join(", "),
  );
if (result.data.COOKIE_SAME_SITE === "none" && env.NODE_ENV !== "production")
  throw new Error("Cross-site cookies require production HTTPS");
export const auth = result.data;
