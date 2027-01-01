import type { RequestHandler } from "express";
import { checkDatabaseReadiness } from "../config/database";
export const ready: RequestHandler = async (_req, res) => {
  const success = await checkDatabaseReadiness();
  res
    .status(success ? 200 : 503)
    .set("Cache-Control", "no-store")
    .json({
      success,
      message: success ? "WorkPulse API is ready" : "Database unavailable",
      database: success ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    });
};
