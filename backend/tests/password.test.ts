import {
  generateTemporaryPassword,
  hashPassword,
  comparePassword,
} from "../src/utils/password";
import { permanentPassword } from "../src/validators/auth.validator";
test("independent bcrypt salts and matching", async () => {
  const value = generateTemporaryPassword();
  const hash = await hashPassword(value);
  expect(hash.startsWith("$2")).toBe(true);
  expect(hash === (await hashPassword(value))).toBe(false);
  expect(await comparePassword(value, hash)).toBe(true);
  expect(await comparePassword(value + " ", hash)).toBe(false);
});
test("temporary passwords meet policy and vary", () => {
  const values = Array.from({ length: 100 }, generateTemporaryPassword);
  expect(
    values.every(
      (v) => v.length >= 16 && permanentPassword.safeParse(v).success,
    ),
  ).toBe(true);
  expect(new Set(values).size).toBe(100);
});
test("UTF-8 byte limit prevents silent truncation", async () => {
  const value = generateTemporaryPassword() + "界".repeat(20);
  expect(permanentPassword.safeParse(value).success).toBe(false);
  await expect(hashPassword(value)).rejects.toThrow();
});
