import { ready } from "./routes/ready";
import { authRoutes } from "./routes/auth.routes";
import { employeeRoutes } from "./routes/employee.routes";
import { csrfProtection } from "./middleware/csrfProtection";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { health } from "./routes/health";
import { AppError } from "./utils/AppError";
import { handleError } from "./middleware/errors";
export function createApp() {
  const app = express();
  if (env.TRUST_PROXY_HOPS) app.set("trust proxy", env.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(cors({ origin: [env.CLIENT_URL], credentials: true }));
  app.use(["/api/auth", "/api/employees"], (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", csrfProtection);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api/auth", authRoutes());
  app.use("/api/employees", employeeRoutes());
  app.use("/api/health", health);
  app.get("/api/ready", ready);
  app.use((_req, _res, next) =>
    next(new AppError(404, "Requested resource not found")),
  );
  app.use(handleError);
  return app;
}
export const app = createApp();
