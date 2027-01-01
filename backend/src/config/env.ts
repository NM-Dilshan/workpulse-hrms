import { validTimezone } from "../utils/timezone";
import dotenv from "dotenv";
import { z } from "zod";
dotenv.config({ quiet: true });
const result = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    CLIENT_URL: z
      .url({ protocol: /^https?$/ })
      .refine((value) => URL.canParse(value) && new URL(value).origin === value)
      .default("http://localhost:3000"),
    MONGODB_URI: z.string().optional(),
    MONGODB_TEST_URI: z.string().optional(),
    APP_TIMEZONE: z.string().refine(validTimezone).default("Asia/Colombo"),
  })
  .safeParse(process.env);
if (!result.success)
  throw new Error(
    "Invalid configuration for " +
      result.error.issues.map((issue) => issue.path.join(".")).join(", "),
  );
export const env = result.data;
