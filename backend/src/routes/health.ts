import { Router } from "express";
export const health = Router();
health.get("/", (_req, res) => {
  res
    .set("Cache-Control", "no-store")
    .json({
      success: true,
      message: "WorkPulse API is running",
      timestamp: new Date().toISOString(),
    });
});
