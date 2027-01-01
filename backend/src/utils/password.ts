import bcrypt from "bcrypt";
import { randomInt } from "node:crypto";
import { env } from "../config/env";
import { permanentPassword } from "../validators/auth.validator";

export async function hashPassword(password: string) {
  return bcrypt.hash(permanentPassword.parse(password), env.BCRYPT_ROUNDS);
}
export async function comparePassword(password: string, hash: string) {
  return Buffer.byteLength(password) <= 72 && bcrypt.compare(password, hash);
}
export function generateTemporaryPassword() {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*+-_?";
  while (true) {
    const candidate = Array.from(
      { length: 20 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
    if (permanentPassword.safeParse(candidate).success) return candidate;
  }
}
