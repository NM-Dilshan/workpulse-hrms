import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { env } from "../config/env";
import { User } from "../models/User";
import { comparePassword, hashPassword } from "../utils/password";
import { AppError } from "../utils/AppError";

type Account = InstanceType<typeof User>;
export function safeUser(user: Account) {
  const {
    employeeId,
    fullName,
    email,
    role,
    mustChangePassword,
    phone,
    department,
    designation,
    isActive,
  } = user;
  return {
    id: user._id.toString(),
    employeeId,
    fullName,
    email,
    role,
    mustChangePassword,
    phone,
    department,
    designation,
    isActive,
  };
}
export type SessionUser = ReturnType<typeof safeUser> & {
  tokenVersion: number;
};
const dummyHash = bcrypt.hash(
  randomBytes(32).toString("hex"),
  env.BCRYPT_ROUNDS,
);
export async function login(email: string, password: string) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = await comparePassword(
    password,
    user?.passwordHash ?? (await dummyHash),
  );
  const failure = new AppError(401, "Invalid email or password");
  if (!valid || !user?.isActive) throw failure;
  const current = await User.findOneAndUpdate(
    { _id: user._id, isActive: true, tokenVersion: user.tokenVersion },
    { $currentDate: { lastLoginAt: true } },
    { returnDocument: "after" },
  );
  if (!current) throw failure;
  return current;
}
export async function changePassword(
  session: SessionUser,
  currentPassword: string,
  newPassword: string,
) {
  const filter = {
    _id: session.id,
    tokenVersion: session.tokenVersion,
    isActive: true,
  };
  const conflict = new AppError(409, "Session changed. Please sign in again.");
  const user = await User.findOne(filter).select("+passwordHash");
  if (!user) throw conflict;
  if (!(await comparePassword(currentPassword, user.passwordHash)))
    throw new AppError(400, "Current password is incorrect");
  if (await comparePassword(newPassword, user.passwordHash))
    throw new AppError(400, "Choose a different password");
  const passwordHash = await hashPassword(newPassword);
  const updated = await User.findOneAndUpdate(
    filter,
    {
      $set: { passwordHash, mustChangePassword: false },
      $currentDate: { passwordChangedAt: true },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw conflict;
  return updated;
}
export async function revokeSession(id: string, tokenVersion: number) {
  await User.updateOne(
    { _id: id, tokenVersion, isActive: true },
    { $inc: { tokenVersion: 1 } },
  );
}
