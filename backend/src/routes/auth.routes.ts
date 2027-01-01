import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authLimiter } from "../middleware/rateLimiter";
import {
  me,
  signIn,
  signOut,
  updatePassword,
} from "../controllers/auth.controller";
export function authRoutes() {
  const router = Router();
  router.post("/login", authLimiter(true), signIn);
  router.get("/me", authenticate, me);
  router.patch(
    "/change-password",
    authenticate,
    authLimiter(false),
    updatePassword,
  );
  router.post("/logout", signOut);
  return router;
}
