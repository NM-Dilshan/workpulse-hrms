import type { Request, RequestHandler } from "express";
import { User } from "../models/User";
import { safeUser } from "../services/auth.service";
import { AppError } from "../utils/AppError";
import { cookieName, clearAuthCookie } from "../utils/cookies";
import { verifyAccessToken } from "../utils/jwt";
import type { Role } from "../constants/domain";
export function currentUser(req: Request) {
  if (!req.user) throw new AppError(401, "Authentication required");
  return req.user;
}
export const authenticate: RequestHandler = async (req, res, next) => {
  const claims = verifyAccessToken(req.cookies?.[cookieName]);
  const user =
    claims &&
    (await User.findOne({
      _id: claims.sub,
      isActive: true,
      tokenVersion: claims.tokenVersion,
    }));
  if (!user) {
    clearAuthCookie(res);
    throw new AppError(401, "Authentication required");
  }
  req.user = { ...safeUser(user), tokenVersion: user.tokenVersion };
  next();
};
export const requirePasswordChanged: RequestHandler = (req, res, next) => {
  if (currentUser(req).mustChangePassword) {
    res
      .status(403)
      .json({
        success: false,
        code: "PASSWORD_CHANGE_REQUIRED",
        message: "Please change your temporary password before continuing.",
      });
    return;
  }
  next();
};
export function authorize(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(currentUser(req).role))
      throw new AppError(
        403,
        "You do not have permission to perform this action",
      );
    next();
  };
}
export function protect(...roles: Role[]) {
  return [authenticate, requirePasswordChanged, authorize(...roles)];
}
