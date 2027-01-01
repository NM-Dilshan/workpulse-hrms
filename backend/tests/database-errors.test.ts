import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import { handleError } from "../src/middleware/errors";

function response(error: unknown) {
  const app = express();
  app.get("/", (_req, _res, next) => next(error));
  app.use(handleError);
  return request(app).get("/");
}
test.each([
  ["email", "An employee with this email already exists"],
  ["employeeId", "Employee ID already exists"],
  ["employee", "An active attendance session already exists"],
  ["unknown", "Resource already exists"],
])("sanitized conflict for %s", async (field, message) => {
  await response({
    code: 11000,
    keyPattern: { [field]: 1 },
    message: "private details",
  }).expect(409, { success: false, message });
});
test.each([
  new mongoose.Error.CastError("ObjectId", "bad", "employee"),
  new mongoose.Error.ValidationError(),
])("invalid data maps to 400", async (error) => {
  await response(error).expect(400, {
    success: false,
    message: "Invalid input data",
  });
});
test("network errors omit internal details", async () => {
  await response(
    new mongoose.mongo.MongoNetworkError("private details"),
  ).expect(503, { success: false, message: "Database service unavailable" });
});
