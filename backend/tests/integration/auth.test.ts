import request from "supertest";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { createApp } from "../../src/app";
import { auth } from "../../src/config/auth";
import { env } from "../../src/config/env";
import { User } from "../../src/models/User";
import { protect } from "../../src/middleware/authenticate";
import { handleError } from "../../src/middleware/errors";
import {
  generateTemporaryPassword,
  hashPassword,
  comparePassword,
} from "../../src/utils/password";
import { cookieName } from "../../src/utils/cookies";
import { seedAdmin } from "../../src/scripts/seedAdmin";
import { startTestDatabase, stopTestDatabase } from "../helpers/database";

jest.setTimeout(30000);
beforeAll(startTestDatabase, 1800000);
afterAll(stopTestDatabase);
const email = () => new Types.ObjectId().toString() + "@example.org";
const password = generateTemporaryPassword();
const replacement = generateTemporaryPassword();
const change = {
  currentPassword: password,
  newPassword: replacement,
  confirmPassword: replacement,
};
const headers = { Origin: env.CLIENT_URL, "X-WorkPulse-Request": "1" };
const path = "/api/auth";
let api = request(createApp());
beforeEach(() => {
  api = request(createApp());
});
const post = (endpoint: string) => api.post(path + endpoint).set(headers);
const login = (address: string, secret = password) =>
  post("/login").send({ email: address, password: secret });
const cookie = (response: request.Response): string =>
  response.headers["set-cookie"][0].split(";")[0];
const me = (session: string) => api.get(path + "/me").set("Cookie", session);
const update = (session: string, body: object = change) =>
  api
    .patch(path + "/change-password")
    .set(headers)
    .set("Cookie", session)
    .send(body);
const logout = (session: string) =>
  post("/logout").set("Cookie", session).send({});
const testRoutes = express();
testRoutes.use(cookieParser());
testRoutes.get("/admin", ...protect("ADMIN"), (_req, res) =>
  res.sendStatus(200),
);
testRoutes.get("/employee", ...protect("EMPLOYEE"), (_req, res) =>
  res.sendStatus(200),
);
testRoutes.use(handleError);
const access = (route: string, session: string) =>
  request(testRoutes).get(route).set("Cookie", session);
async function account(
  role: "ADMIN" | "EMPLOYEE" = "EMPLOYEE",
  restricted = false,
) {
  return User.create({
    email: email(),
    role,
    employeeId: new Types.ObjectId().toString(),
    fullName: "Fixture Person",
    phone: "0771234567",
    designation: "Tester",
    department: "QA",
    passwordHash: await hashPassword(password),
    mustChangePassword: restricted,
  });
}
async function signedIn(
  role: "ADMIN" | "EMPLOYEE" = "EMPLOYEE",
  restricted = false,
) {
  const user = await account(role, restricted);
  const response = await login(user.email).expect(200);
  return { user, response, session: cookie(response) };
}
test.each(["ADMIN", "EMPLOYEE"] as const)(
  "%s login normalizes email, records time and returns only public fields",
  async (role) => {
    const user = await account(role);
    const response = await login(" " + user.email.toUpperCase() + " ").expect(
      200,
    );
    expect(response.body).toEqual({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          employeeId: user.employeeId,
          role,
          mustChangePassword: false,
        },
      },
    });
    expect((await User.findById(user.id))?.lastLoginAt).toBeInstanceOf(Date);
    const header = response.headers["set-cookie"][0];
    expect(
      ["HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=28800"].every((s) =>
        header.includes(s),
      ),
    ).toBe(true);
    const profile = await me(cookie(response))
      .expect(200)
      .expect("Cache-Control", "no-store");
    expect(Object.keys(profile.body.data.user).sort()).toEqual(
      [
        "id",
        "employeeId",
        "fullName",
        "email",
        "phone",
        "department",
        "designation",
        "role",
        "isActive",
        "mustChangePassword",
      ].sort(),
    );
  },
);
test.each(["wrong", "unknown", "inactive"])(
  "generic rejection for %s",
  async (mode) => {
    const user = await account();
    if (mode === "inactive")
      await User.updateOne({ _id: user.id }, { isActive: false });
    await login(
      mode === "unknown" ? email() : user.email,
      mode === "wrong" ? replacement : password,
    ).expect(401, { success: false, message: "Invalid email or password" });
  },
);
test.each([
  { email: email() },
  { password },
  { email: "invalid", password },
  { email: email(), password, role: "ADMIN" },
  { email: email(), password: 1 },
  { email: email(), password: "" },
])("invalid login #%#", async (body) => {
  await post("/login").send(body).expect(400);
});
test("no public registration", async () => {
  await post("/register").send({}).expect(404);
});
test("missing cookie is unauthorized", async () => {
  await api.get(path + "/me").expect(401);
  await request(testRoutes).get("/admin").expect(401);
});
test("malformed token is unauthorized", async () => {
  await me(cookieName + "=invalid").expect(401);
});
test.each([
  { exp: 1 },
  { iss: "other" },
  { aud: "other" },
  { tokenVersion: 5 },
  { sub: "bad" },
  { tokenVersion: -1 },
])("invalid claims #%#", async (patch) => {
  const user = await account();
  const token = jwt.sign(
    {
      sub: user.id,
      tokenVersion: 0,
      iss: "workpulse-api",
      aud: "workpulse-web",
      exp: Math.floor(Date.now() / 1000) + 300,
      ...patch,
    },
    auth.JWT_SECRET,
  );
  await me(cookieName + "=" + token).expect(401);
});
test.each(["disabled", "deleted"])(
  "existing cookie rejected after user is %s",
  async (mode) => {
    const { user, session } = await signedIn();
    if (mode === "disabled")
      await User.updateOne({ _id: user.id }, { isActive: false });
    else await user.deleteOne();
    await me(session).expect(401);
  },
);
test.each(["ADMIN", "EMPLOYEE"] as const)(
  "%s permissions come from database",
  async (role) => {
    const { session } = await signedIn(role);
    await access("/admin", session).expect(role === "ADMIN" ? 200 : 403);
    await access("/employee", session).expect(role === "EMPLOYEE" ? 200 : 403);
  },
);
test("temporary session restricted but can read profile and logout", async () => {
  const { session, response } = await signedIn("EMPLOYEE", true);
  expect(response.body.data.user.mustChangePassword).toBe(true);
  await me(session).expect(200);
  const denied = await access("/employee", session).expect(403);
  expect(denied.body.code).toBe("PASSWORD_CHANGE_REQUIRED");
  await logout(session).expect(200);
  await me(session).expect(401);
});
test.each(["ADMIN", "EMPLOYEE"] as const)(
  "%s password change rotates all sessions",
  async (role) => {
    const { session, user } = await signedIn(role, role === "EMPLOYEE");
    const response = await update(session).expect(200);
    expect(response.body.data.user).toEqual({
      id: user.id,
      role,
      mustChangePassword: false,
    });
    const current = await User.findById(user.id)
      .select("+passwordHash")
      .orFail();
    expect(await comparePassword(replacement, current.passwordHash)).toBe(true);
    expect(current.tokenVersion).toBe(1);
    expect(current.passwordChangedAt).toBeInstanceOf(Date);
    expect(current.mustChangePassword).toBe(false);
    await me(session).expect(401);
    await me(cookie(response)).expect(200);
    await access(
      role === "ADMIN" ? "/admin" : "/employee",
      cookie(response),
    ).expect(200);
    await login(user.email).expect(401);
    await login(user.email, replacement).expect(200);
  },
);
test.each([
  { currentPassword: generateTemporaryPassword() },
  { newPassword: "weak", confirmPassword: "weak" },
  { confirmPassword: password },
  { newPassword: password, confirmPassword: password },
  { id: "unexpected" },
])("invalid password change #%#", async (patch) => {
  const { session } = await signedIn();
  await update(session, { ...change, ...patch }).expect(400);
  await me(session).expect(200);
});
test("concurrent changes have one winner", async () => {
  const { session } = await signedIn();
  const other = generateTemporaryPassword();
  const results = await Promise.all([
    update(session),
    update(session, { ...change, newPassword: other, confirmPassword: other }),
  ]);
  expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  expect(results.some((r) => [401, 409].includes(r.status))).toBe(true);
});
test("logout clears cookie and replay cannot revoke a newer session", async () => {
  const { session, user } = await signedIn();
  const response = await logout(session).expect(200);
  expect(response.headers["set-cookie"][0].startsWith(cookieName + "=;")).toBe(
    true,
  );
  await me(session).expect(401);
  const fresh = cookie(await login(user.email).expect(200));
  await logout(session).expect(200);
  await post("/logout").send({}).expect(200);
  await logout(cookieName + "=invalid").expect(200);
  await me(fresh).expect(200);
});
test("five failed attempts trigger IP limit, success and health excluded", async () => {
  const user = await account();
  await login(user.email).expect(200);
  for (let i = 0; i < 5; i++) await login(user.email, replacement).expect(401);
  await login(user.email).expect(429).expect("RateLimit", /.+/);
  await api.get("/api/health").expect(200);
});
test("mutations require trusted Origin, header and JSON", async () => {
  await post("/login")
    .set("Origin", "https://example.invalid")
    .send({})
    .expect(403);
  await api
    .post(path + "/logout")
    .set("Origin", env.CLIENT_URL)
    .send({})
    .expect(403);
  await api
    .patch(path + "/change-password")
    .set("X-WorkPulse-Request", "1")
    .send({})
    .expect(403);
  await post("/login").type("text").send("hello").expect(400);
});
test("seed creates admin once and never resets credentials", async () => {
  const input = {
    ADMIN_NAME: "Fixture Admin",
    ADMIN_EMAIL: email(),
    ADMIN_PASSWORD: password,
  };
  await seedAdmin(input);
  await seedAdmin({
    ...input,
    ADMIN_EMAIL: input.ADMIN_EMAIL.toUpperCase(),
    ADMIN_PASSWORD: replacement,
  });
  const filter = { email: input.ADMIN_EMAIL };
  expect(await User.countDocuments(filter)).toBe(1);
  const user = await User.findOne(filter).select("+passwordHash").orFail();
  expect(user.role).toBe("ADMIN");
  expect(user.mustChangePassword).toBe(false);
  expect(await comparePassword(password, user.passwordHash)).toBe(true);
});
test("seed refuses employee promotion", async () => {
  const user = await account();
  await expect(
    seedAdmin({
      ADMIN_NAME: "Fixture Admin",
      ADMIN_EMAIL: user.email,
      ADMIN_PASSWORD: password,
    }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await User.findById(user.id))?.role).toBe("EMPLOYEE");
});

test("expired logout does not revoke a current session", async () => {
  const { session, user } = await signedIn();
  const expired = jwt.sign(
    {
      sub: user.id,
      tokenVersion: 0,
      iss: "workpulse-api",
      aud: "workpulse-web",
      exp: 1,
    },
    auth.JWT_SECRET,
  );
  await logout(cookieName + "=" + expired).expect(200);
  await me(session).expect(200);
});
test("a different key or algorithm cannot sign a valid session", async () => {
  const user = await account();
  const claims = {
    sub: user.id,
    tokenVersion: 0,
    iss: "workpulse-api",
    aud: "workpulse-web",
    exp: Math.floor(Date.now() / 1000) + 300,
  };
  await me(
    cookieName + "=" + jwt.sign(claims, generateTemporaryPassword()),
  ).expect(401);
  await me(
    cookieName +
      "=" +
      jwt.sign(claims, auth.JWT_SECRET, { algorithm: "HS384" }),
  ).expect(401);
});
test("password changes have an independent rate limit", async () => {
  const { session } = await signedIn();
  for (let i = 0; i < 10; i++) await update(session, {}).expect(400);
  await update(session, {}).expect(429);
  await me(session).expect(200);
});
test("an outdated version cannot survive account reactivation", async () => {
  const { user, session } = await signedIn();
  await User.updateOne(
    { _id: user.id },
    { $set: { isActive: false }, $inc: { tokenVersion: 1 } },
  );
  await User.updateOne({ _id: user.id }, { isActive: true });
  await me(session).expect(401);
  await login(user.email).expect(200);
});
