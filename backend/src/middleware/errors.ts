import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError";
export const handleError: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(error);
  let failure = new AppError(500, "Internal server error");
  if (error instanceof AppError) failure = error;
  else if (error instanceof Error && "status" in error) {
    if (error.status === 400)
      failure = new AppError(400, "Invalid request body");
    if (error.status === 413)
      failure = new AppError(413, "Request body too large");
    if (error.status === 415)
      failure = new AppError(415, "Unsupported encoding");
  }
  res.status(failure.status).json({ success: false, message: failure.message });
};
