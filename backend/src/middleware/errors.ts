import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError";
import mongoose from "mongoose";

function conflict(error: object, employeeRoute: boolean) {
  const pattern = "keyPattern" in error ? error.keyPattern : null;
  const keys =
    pattern && typeof pattern === "object" ? Object.keys(pattern) : [];
  if (keys.length === 1) {
    switch (keys[0]) {
      case "email":
        return employeeRoute
          ? "An account with this email already exists"
          : "An employee with this email already exists";
      case "employeeId":
        return "Employee ID already exists";
      case "employee":
        return "An active attendance session already exists";
    }
  }
  return "Resource already exists";
}
export const handleError: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next,
) => {
  if (res.headersSent) return next(error);
  let failure = new AppError(500, "Internal server error");
  if (error instanceof AppError) failure = error;
  else if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError ||
    error instanceof mongoose.Error.StrictModeError
  )
    failure = new AppError(400, "Invalid input data");
  else if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  )
    failure = new AppError(
      409,
      conflict(error, req.originalUrl.startsWith("/api/employees")),
    );
  else if (
    error instanceof Error &&
    [
      "MongoNetworkError",
      "MongoNetworkTimeoutError",
      "MongooseServerSelectionError",
      "MongoServerSelectionError",
      "MongoTopologyClosedError",
      "MongoNotConnectedError",
      "MongoOperationTimeoutError",
      "MongoServerClosedError",
    ].includes(error.name)
  )
    failure = new AppError(503, "Database service unavailable");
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
