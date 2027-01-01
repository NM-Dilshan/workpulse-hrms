import type { RequestHandler } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    if (
      req.get("Origin") !== env.CLIENT_URL ||
      req.get("X-WorkPulse-Request") !== "1"
    )
      throw new AppError(403, "Untrusted request");
    if (!req.is("application/json"))
      throw new AppError(400, "Expected application/json");
  }
  next();
};
