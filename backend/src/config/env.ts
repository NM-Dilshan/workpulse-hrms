import dotenv from "dotenv";
import { z } from "zod";
dotenv.config({ quiet: true });
const result = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    CLIENT_URL: z
      .url({ protocol: /^https?$/ })
      .refine((value) => new URL(value).origin === value)
      .default("http://localhost:3000"),
    APP_TIMEZONE: z
      .string()
      .refine((zone) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: zone });
          return true;
        } catch {
          return false;
        }
      })
      .default("Asia/Colombo"),
  })
  .safeParse(process.env);
if (!result.success)
  throw new Error(
    "Invalid configuration for " +
      result.error.issues.map((issue) => issue.path.join(".")).join(", "),
  );
export const env = result.data;
