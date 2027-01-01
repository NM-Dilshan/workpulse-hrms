import type { RequestHandler } from "express";
import { z } from "zod";
import {
  login,
  changePassword,
  safeUser,
  revokeSession,
} from "../services/auth.service";
import { loginBody, changeBody, parseBody } from "../validators/auth.validator";
import { clearAuthCookie, setAuthCookie, cookieName } from "../utils/cookies";
import { verifyAccessToken } from "../utils/jwt";
import { currentUser } from "../middleware/authenticate";
export const signIn: RequestHandler = async (req, res) => {
  const { email, password } = parseBody(loginBody, req.body);
  const account = await login(email, password);
  const { id, employeeId, fullName, role, mustChangePassword } =
    safeUser(account);
  setAuthCookie(res, id, account.tokenVersion);
  res.json({
    success: true,
    message: "Login successful",
    data: {
      user: {
        id,
        employeeId,
        fullName,
        email: account.email,
        role,
        mustChangePassword,
      },
    },
  });
};
export const me: RequestHandler = (req, res) => {
  const {
    id,
    employeeId,
    fullName,
    email,
    role,
    phone,
    department,
    designation,
    isActive,
    mustChangePassword,
  } = currentUser(req);
  res.json({
    success: true,
    data: {
      user: {
        id,
        employeeId,
        fullName,
        email,
        role,
        phone,
        department,
        designation,
        isActive,
        mustChangePassword,
      },
    },
  });
};
export const updatePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = parseBody(changeBody, req.body);
  const account = await changePassword(
    currentUser(req),
    currentPassword,
    newPassword,
  );
  const { id, role, mustChangePassword } = safeUser(account);
  setAuthCookie(res, id, account.tokenVersion);
  res.json({
    success: true,
    message: "Password changed successfully",
    data: { user: { id, role, mustChangePassword } },
  });
};
export const signOut: RequestHandler = async (req, res) => {
  parseBody(z.strictObject({}), req.body ?? {});
  const claims = verifyAccessToken(req.cookies?.[cookieName]);
  clearAuthCookie(res);
  if (claims) await revokeSession(claims.sub, claims.tokenVersion);
  res.json({ success: true, message: "Logout successful" });
};
