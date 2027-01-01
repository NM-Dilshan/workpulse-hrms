import { rateLimit } from "express-rate-limit";
export function authLimiter(login: boolean) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: login ? 5 : 10,
    skipSuccessfulRequests: login,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: login
        ? "Too many login attempts. Please try again later."
        : "Too many password changes. Please try again later.",
    },
  });
}
