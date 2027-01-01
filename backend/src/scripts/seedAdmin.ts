import { z } from "zod";
import { env } from "../config/env";
import { connectDatabase, disconnectDatabase } from "../config/database";
import { User } from "../models/User";
import { email, permanentPassword } from "../validators/auth.validator";
import { hashPassword } from "../utils/password";
import { AppError } from "../utils/AppError";
const credentials = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(100),
  ADMIN_EMAIL: email,
  ADMIN_PASSWORD: permanentPassword,
});
export function readAdmin(input: unknown) {
  const result = credentials.safeParse(input);
  if (!result.success)
    throw new AppError(
      400,
      "Invalid seed configuration: " +
        [...new Set(result.error.issues.map((i) => i.path[0]))].join(", "),
    );
  return result.data;
}
export async function seedAdmin(input: unknown) {
  const {
    ADMIN_NAME: fullName,
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD: password,
  } = readAdmin(input);
  const existing = await User.findOne({ email });
  if (!existing) {
    try {
      await User.create({
        fullName,
        email,
        role: "ADMIN",
        isActive: true,
        mustChangePassword: false,
        passwordHash: await hashPassword(password),
      });
      return "Administrator created";
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === 11000))
        throw error;
    }
  }
  const account = existing ?? (await User.findOne({ email }).orFail());
  if (account.role !== "ADMIN")
    throw new AppError(
      409,
      "Email belongs to an employee. No account changed.",
    );
  return "Administrator already exists. No account changed.";
}
async function main() {
  if (env.NODE_ENV !== "development")
    throw new AppError(403, "Seed only in development");
  const input = readAdmin(process.env);
  await connectDatabase();
  console.log(await seedAdmin(input));
}
if (require.main === module)
  void main()
    .finally(disconnectDatabase)
    .catch((error) => {
      console.error(
        error instanceof AppError
          ? error.message
          : "Administrator initialization failed. Check database access.",
      );
      process.exitCode = 1;
    });
