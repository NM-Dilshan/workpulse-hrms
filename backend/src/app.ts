import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { health } from "./routes/health";
import { AppError } from "./utils/AppError";
import { handleError } from "./middleware/errors";
export const app = express();
app.use(helmet());
app.use(cors({ origin: [env.CLIENT_URL], credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api/health", health);
app.use((_req, _res, next) =>
  next(new AppError(404, "Requested resource not found")),
);
app.use(handleError);
