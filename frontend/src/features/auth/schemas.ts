import { z } from "zod";
const fits = (v: string) => new TextEncoder().encode(v).length <= 72;
export const rules: [string, (v: string) => boolean][] = [
  ["12+ characters", (v) => Array.from(v).length >= 12],
  ["Uppercase (A-Z)", (v) => /[A-Z]/.test(v)],
  ["Lowercase (a-z)", (v) => /[a-z]/.test(v)],
  ["One number", (v) => /[0-9]/.test(v)],
  ["Special character", (v) => /[^\p{L}\p{N}\s]/u.test(v)],
  ["≤ 72 UTF-8 bytes", fits],
];
const password = z
  .string()
  .min(1, "Enter your password.")
  .refine(fits, "Use at most 72 UTF-8 bytes.");
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254)
    .pipe(z.email("Enter a valid email address.")),
  password,
});
export const changeSchema = z
  .object({
    currentPassword: password,
    newPassword: password.refine(
      (v) => rules.every(([, check]) => check(v)),
      "Meet all the password requirements.",
    ),
    confirmPassword: password,
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a different password.",
  })
  .refine((v) => v.confirmPassword === v.newPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
export type Login = z.infer<typeof loginSchema>;
export type Change = z.infer<typeof changeSchema>;
