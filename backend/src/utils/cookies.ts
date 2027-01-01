import type { CookieOptions, Response } from "express";
import { env } from "../config/env";
import { auth } from "../config/auth";
import { generateAccessToken } from "./jwt";
export const cookieName = "workpulse_session";
export function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    path: "/",
    sameSite: auth.COOKIE_SAME_SITE,
    secure: env.NODE_ENV === "production",
  };
}
export function setAuthCookie(res: Response, id: string, version: number) {
  res.cookie(cookieName, generateAccessToken(id, version), {
    ...getAuthCookieOptions(),
    maxAge: auth.JWT_EXPIRES_IN * 1000,
  });
}
export function clearAuthCookie(res: Response) {
  res.clearCookie(cookieName, getAuthCookieOptions());
}
