import { z } from "zod";
import { AppError } from "../utils/AppError";
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z
  .string()
  .min(1, "Password is required")
  .refine(
    (s) => Buffer.byteLength(s) <= 72,
    "Password cannot exceed 72 UTF-8 bytes",
  );
export const permanentPassword = password
  .refine((s) => Array.from(s).length >= 12, "Use at least 12 characters")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[0-9]/, "Include a number")
  .regex(/[^\p{L}\p{N}\s]/u, "Include a special character");
export const loginBody = z.strictObject({ email, password });
export const changeBody = z
  .strictObject({
    currentPassword: password,
    newPassword: permanentPassword,
    confirmPassword: password,
  })
  .refine(
    (v) => v.newPassword === v.confirmPassword,
    "Password confirmation must match",
  )
  .refine(
    (v) => v.newPassword !== v.currentPassword,
    "Choose a different password",
  );
export function parseBody<T>(schema: z.ZodType<T>, body: unknown) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new AppError(
      400,
      issue.code === "unrecognized_keys"
        ? "Unexpected request properties"
        : issue.path[0] === "email"
          ? "A valid email is required"
          : issue.code === "invalid_type"
            ? "Required fields must be strings"
            : issue.message,
    );
  }
  return result.data;
}
