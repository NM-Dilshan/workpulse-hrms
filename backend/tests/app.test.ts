import request from "supertest";
import { app } from "../src/app";
const api = request(app);
const health = () => api.get("/api/health");
test("health returns 200", async () => {
  await health().expect(200);
});
test("health succeeds", async () => {
  expect((await health()).body.success).toBe(true);
});
test("health message", async () => {
  expect((await health()).body.message).toBe("WorkPulse API is running");
});
test("current UTC timestamp", async () => {
  const start = Date.now();
  const { timestamp } = (await health()).body;
  const date = new Date(timestamp);
  expect(date.toISOString()).toBe(timestamp);
  expect(date.getTime()).toBeGreaterThanOrEqual(start);
  expect(date.getTime()).toBeLessThanOrEqual(Date.now());
});
test("unknown path returns 404", async () => {
  await api.get("/unknown").expect(404);
});
test("consistent error body", async () => {
  await api
    .get("/unknown")
    .expect({ success: false, message: "Requested resource not found" });
});
test("rejects malformed JSON", async () => {
  await api
    .post("/")
    .type("json")
    .send("{")
    .expect(400, { success: false, message: "Invalid request body" });
});
