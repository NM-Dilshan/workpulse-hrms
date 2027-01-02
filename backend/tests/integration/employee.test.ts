import request from "supertest";
import jwt from "jsonwebtoken";
import { auth } from "../../src/config/auth";
import { Types } from "mongoose";
import { createApp } from "../../src/app";
import { User, Attendance } from "../../src/models";
import { Counter } from "../../src/models/Counter";
import {
  generateTemporaryPassword,
  hashPassword,
  comparePassword,
} from "../../src/utils/password";
import { permanentPassword } from "../../src/validators/auth.validator";
import { cookieName } from "../../src/utils/cookies";
import { generateAccessToken } from "../../src/utils/jwt";
import { startTemporaryDatabase, stopTestDatabase } from "../helpers/database";
import { headers, cookie } from "../helpers/auth";

const base = "/api/employees";
const input = {
  fullName: "Kasun Perera",
  email: "kasun@example.org",
  phone: "0771234567",
  department: "Engineering",
  designation: "Engineer",
};
const secret = generateTemporaryPassword();
const adminEmail = "manager@example.org";
let admin: string, adminId: string, passwordHash: string;
let api = request(createApp());
const login = (email: string, password: string) =>
  api.post("/api/auth/login").set(headers).send({ email, password });
const me = (session: string) => api.get("/api/auth/me").set("Cookie", session);
const get = (path = "") => api.get(base + path).set("Cookie", admin);
const post = (path: string, body: object) =>
  api
    .post(base + path)
    .set(headers)
    .set("Cookie", admin)
    .send(body);
const patch = (path: string, body: object = {}) =>
  api
    .patch(base + path)
    .set(headers)
    .set("Cookie", admin)
    .send(body);
const create = (body: object = input) => post("", body);
const token = (id: string, version = 0) =>
  cookieName + "=" + generateAccessToken(id, version);
const fixture = (
  employeeId = "EMP-0001",
  changes: Partial<typeof input> = {},
) =>
  User.create({
    ...input,
    email: employeeId + "@example.org",
    ...changes,
    employeeId,
    passwordHash,
    mustChangePassword: false,
  });
function safe(response: request.Response) {
  expect(
    /passwordHash|tokenVersion|temporaryPassword|credentials|__v|_id|deactivatedBy/.test(
      response.text,
    ),
  ).toBe(false);
}

beforeAll(async () => {
  await startTemporaryDatabase();
  passwordHash = await hashPassword(secret);
  const manager = await User.create({
    fullName: "Test Admin",
    role: "ADMIN",
    email: adminEmail,
    passwordHash,
    department: "Management",
  });
  adminId = String(manager._id);
  admin = cookie(await login(adminEmail, secret).expect(200));
}, 1800000);
afterAll(stopTestDatabase);
beforeEach(async () => {
  api = request(createApp());
  // This suite always owns a fresh MongoMemoryServer, even if a test URI is configured.
  await Attendance.deleteMany({});
  await User.deleteMany({ role: "EMPLOYEE" });
  await Counter.deleteMany({});
});

test("administrator and employee lifecycle through HTTP", async () => {
  admin = cookie(await login(adminEmail, secret).expect(200));
  const result = await create({
    ...input,
    email: " KASUN@Example.org ",
    fullName: " Kasun Perera ",
  })
    .expect(201)
    .expect("Cache-Control", "no-store");
  const { employee, credentials } = result.body.data;
  expect(employee).toEqual({
    ...input,
    id: expect.any(String),
    createdAt: expect.any(String),
    employeeId: "EMP-0001",
    role: "EMPLOYEE",
    isActive: true,
    mustChangePassword: true,
  });
  expect(credentials.email).toBe(input.email);
  const temp = credentials.temporaryPassword;
  expect(permanentPassword.safeParse(temp).success).toBe(true);
  expect(temp.length).toBe(20);
  const stored = await User.findById(employee.id)
    .select("+passwordHash")
    .lean()
    .orFail();
  expect(JSON.stringify(stored).includes(temp)).toBe(false);
  expect(await comparePassword(temp, stored.passwordHash)).toBe(true);
  const restricted = cookie(await login(input.email, temp).expect(200));
  expect(
    (await api.get(base).set("Cookie", restricted).expect(403)).body.code,
  ).toBe("PASSWORD_CHANGE_REQUIRED");
  const fresh = cookie(
    await api
      .patch("/api/auth/change-password")
      .set(headers)
      .set("Cookie", restricted)
      .send({
        currentPassword: temp,
        newPassword: secret,
        confirmPassword: secret,
      })
      .expect(200),
  );
  expect((await me(fresh).expect(200)).body.data.user.mustChangePassword).toBe(
    false,
  );
  await api.get(base).set("Cookie", fresh).expect(403);
  admin = cookie(await login(adminEmail, secret).expect(200));
  const path = "/" + employee.id;
  const updates = {
    fullName: "Mira Silva",
    department: "Product",
    designation: "Designer",
    phone: "+94 77 123 4567",
  };
  const edited = await patch(path, updates).expect(200);
  safe(edited);
  expect(edited.body.data.employee).toMatchObject({
    ...updates,
    email: input.email,
  });
  expect((await get("?search=mira")).body.data.employees[0].id).toBe(
    employee.id,
  );
  const history = await Attendance.create({
    employee: employee.id,
    checkIn: new Date(1000),
    checkOut: new Date(2000),
    attendanceType: "STANDARD",
    approvalStatus: "APPROVED",
  });
  const inactive = await patch(path + "/deactivate").expect(200);
  safe(inactive);
  expect(inactive.body.data.employee.isActive).toBe(false);
  await patch(path + "/deactivate").expect(200);
  const disabled = await User.findById(employee.id).orFail();
  expect(disabled.tokenVersion).toBe(2);
  expect(String(disabled.deactivatedBy)).toBe(adminId);
  expect(disabled.deactivatedAt).toBeInstanceOf(Date);
  await me(fresh).expect(401);
  await login(input.email, secret).expect(401);
  await post(path + "/reset-password", {}).expect(409);
  await patch(path + "/reactivate").expect(200);
  await patch(path + "/reactivate").expect(200);
  expect(await User.findById(employee.id).lean()).toMatchObject({
    employeeId: "EMP-0001",
    isActive: true,
    deactivatedAt: null,
    deactivatedBy: null,
    mustChangePassword: false,
    tokenVersion: 2,
  });
  await me(fresh).expect(401);
  await login(input.email, secret).expect(200);
  expect(
    await Attendance.exists({ _id: history._id, employee: employee.id }),
  ).toBeTruthy();
}, 30000);

test("employee ID sorting follows numeric order across pages after 9999", async () => {
  await fixture("EMP-10000");
  await fixture("EMP-9999");
  const query = "?sortBy=employeeId&limit=1";
  const first = await get(query + "&sortOrder=asc").expect(200);
  const second = await get(query + "&sortOrder=asc&page=2").expect(200);
  const descending = await get(query + "&sortOrder=desc").expect(200);
  expect(first.body.data.employees[0].employeeId).toBe("EMP-9999");
  expect(second.body.data.employees[0].employeeId).toBe("EMP-10000");
  expect(descending.body.data.employees[0].employeeId).toBe("EMP-10000");
});

test("concurrent deactivation revokes once and reactivation preserves first login", async () => {
  const { employee, credentials } = (await create().expect(201)).body.data;
  const path = "/" + employee.id;
  const signIn = () => login(input.email, credentials.temporaryPassword).expect(200);
  const old = cookie(await signIn());
  const results = await Promise.all([
    patch(path + "/deactivate").expect(200),
    patch(path + "/deactivate").expect(200),
  ]);
  for (const result of results) {
    safe(result);
    expect(result.body.data.employee.isActive).toBe(false);
  }
  const restored = await patch(path + "/reactivate").expect(200);
  safe(restored);
  expect(restored.body.data.employee).toMatchObject({
    isActive: true,
    mustChangePassword: true,
    employeeId: employee.employeeId,
    deactivatedAt: null,
  });
  expect((await User.findById(employee.id).orFail()).tokenVersion).toBe(1);
  await me(old).expect(401);
  const fresh = cookie(await signIn());
  const denied = await api.get(base).set("Cookie", fresh).expect(403);
  expect(denied.body.code).toBe("PASSWORD_CHANGE_REQUIRED");
});

test("sequential allocations never recycle inactive IDs", async () => {
  const first = (await create().expect(201)).body.data.employee;
  await patch("/" + first.id + "/deactivate").expect(200);
  expect(
    (await create({ ...input, email: "second@example.org" }).expect(201)).body
      .data.employee.employeeId,
  ).toBe("EMP-0002");
});
test("legacy numeric maximum and higher counters survive initialization", async () => {
  await fixture("EMP-9999");
  await fixture("EMP-0010");
  expect((await create().expect(201)).body.data.employee.employeeId).toBe(
    "EMP-10000",
  );
  await Counter.updateOne({ _id: "employee" }, { $max: { sequence: 12000 } });
  expect(
    (await create({ ...input, email: "next@example.org" }).expect(201)).body
      .data.employee.employeeId,
  ).toBe("EMP-12001");
});
test("eight simultaneous creates reserve eight different IDs", async () => {
  const responses = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      create({ ...input, email: "person" + i + "@example.org" }),
    ),
  );
  expect(responses.map((r) => r.status)).toEqual(Array(8).fill(201));
  expect(
    new Set(responses.map((r) => r.body.data.employee.employeeId)).size,
  ).toBe(8);
}, 30000);
test("email race has one winner and sanitized conflicts", async () => {
  const results = await Promise.all([
    create(),
    create({ ...input, email: input.email.toUpperCase() }),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(results.find((r) => r.status === 409)?.body).toEqual({
    success: false,
    message: "An account with this email already exists",
  });
  await create().expect(409);
  await create({ ...input, email: adminEmail.toUpperCase() }).expect(409);
});
test.each(Object.keys(input))("missing %s", async (field) => {
  await create({ ...input, [field]: undefined }).expect(400);
});
test.each([
  "role",
  "password",
  "passwordHash",
  "employeeId",
  "createdAt",
  "updatedAt",
  "isActive",
  "tokenVersion",
  "mustChangePassword",
  "deactivatedBy",
  "deactivatedAt",
  "$set",
])("rejects protected %s on create and edit", async (key) => {
  await create({ ...input, [key]: "ADMIN" }).expect(400);
  await patch("/" + adminId, { [key]: "ADMIN" }).expect(400);
});
test.each([
  { fullName: " " },
  { fullName: "A" },
  { phone: "abc" },
  { phone: 771234567 },
  { email: "bad" },
  { email: { $ne: null } },
  { department: [] },
  { designation: " " },
])("rejects invalid fields %#", async (changes) => {
  await create({ ...input, ...changes }).expect(400);
});
test("Unicode names and international phone", async () => {
  await create({
    ...input,
    fullName: "D’Souza-李 M. සිල්වා",
    phone: "+94 77 123 4567",
  }).expect(201);
});

test("search, status, department normalization, pagination and safe profiles", async () => {
  const one = await fixture("EMP-0001", { email: input.email });
  const two = await fixture("EMP-0002", {
    fullName: "Asha Lee",
    department: "engineering",
  });
  await patch("/" + two.id + "/deactivate").expect(200);
  await fixture("EMP-0003", { department: "Human   Resources" });
  await User.updateOne({ _id: one.id }, { $set: { mustChangePassword: true } });
  await User.updateOne({ _id: two.id }, { $set: { mustChangePassword: true } });
  for (const [query, total] of [
    ["search=KAS", 2],
    ["search=Perera", 2],
    ["search=kasun%40", 1],
    ["search=emp-0002", 1],
    ["search=.*", 0],
    ["search=absent", 0],
    ["department=ENGINEERING", 2],
    ["department=Human%20Resources", 1],
    ["status=inactive", 1],
    ["status=active", 2],
    ["status=all", 3],
  ] as const) {
    const res = await get("?" + query).expect(200);
    safe(res);
    expect(res.body.data.employees).toHaveLength(total);
  }
  const page = await get(
    "?sortBy=fullName&sortOrder=asc&page=1&limit=1",
  ).expect(200);
  expect(page.body.data.employees[0].fullName).toBe("Asha Lee");
  expect(page.body.data.pagination).toEqual({
    page: 1,
    limit: 1,
    totalItems: 3,
    totalPages: 3,
    hasNextPage: true,
    hasPreviousPage: false,
  });
  expect((await get("?page=2&limit=2")).body.data.employees).toHaveLength(1);
  const profile = await get("/" + one.id).expect(200);
  safe(profile);
  expect(profile.body.data.employee).toMatchObject({
    ...input,
    id: one.id,
    role: "EMPLOYEE",
    lastLoginAt: null,
    deactivatedAt: null,
    updatedAt: expect.any(String),
  });
  expect((await get("/summary")).body.data).toEqual({
    totalEmployees: 3,
    activeEmployees: 2,
    inactiveEmployees: 1,
    totalDepartments: 2,
    pendingPasswordChanges: 1,
  });
  expect((await get("/departments")).body.data.departments).toEqual([
    "Engineering",
    "Human Resources",
  ]);
});
test("empty statistics exclude administrator", async () => {
  expect((await get("/summary")).body.data).toEqual({
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    totalDepartments: 0,
    pendingPasswordChanges: 0,
  });
  expect((await get("/departments")).body.data.departments).toEqual([]);
});
test.each([
  "page=0",
  "limit=101",
  "limit=-1",
  "page=1.2",
  "page=1&page=2",
  "sortBy=passwordHash",
  "sortOrder=bad",
  "status=other",
  "search[$ne]=x",
  "search=" + "x".repeat(101),
])("rejects query %s", async (q) => {
  await get("?" + q).expect(400);
});
test("bad IDs, missing records and administrator targets", async () => {
  await get("/bad").expect(400, {
    success: false,
    message: "Invalid employee ID",
  });
  for (const id of [adminId, new Types.ObjectId().toString()]) {
    const path = "/" + id;
    await get(path).expect(404, {
      success: false,
      message: "Employee not found",
    });
    await patch(path, { fullName: "Someone Else" }).expect(404);
    await patch(path + "/deactivate").expect(404);
    await patch(path + "/reactivate").expect(404);
    await post(path + "/reset-password", {}).expect(404);
  }
});
test("edit rejects duplicates and empty changes, changed email revokes sessions", async () => {
  const user = await fixture();
  const session = cookie(await login(user.email, secret).expect(200));
  const path = "/" + user.id;
  await patch(path, {}).expect(400);
  await patch(path, { email: adminEmail }).expect(409);
  await patch(path, { email: user.email.toUpperCase() }).expect(200);
  await me(session).expect(200);
  const result = await patch(path, { email: " NEW@EXAMPLE.ORG " }).expect(200);
  expect(result.body.data.employee.email).toBe("new@example.org");
  await me(session).expect(401);
});
test.each(["APPROVED", "PENDING"] as const)(
  "open %s session blocks deactivation",
  async (status) => {
    const employee = await fixture();
    await Attendance.create({
      employee: employee._id,
      checkIn: new Date(),
      approvalStatus: status,
      attendanceType: status === "PENDING" ? "MANUAL" : "STANDARD",
      requestReason: "Test",
    });
    await patch("/" + employee.id + "/deactivate").expect(409);
    expect(
      await User.exists({ _id: employee._id, isActive: true, tokenVersion: 0 }),
    ).toBeTruthy();
    expect(
      await Attendance.exists({ employee: employee._id, checkOut: null }),
    ).toBeTruthy();
  },
);
test("password reset replaces the hash and revokes old logins", async () => {
  const user = await fixture();
  const old = cookie(await login(user.email, secret).expect(200));
  const path = "/" + user.id + "/reset-password";
  await post(path, { password: "chosen" }).expect(400);
  const result = await post(path, {})
    .expect(200)
    .expect("Cache-Control", "no-store");
  expect(Object.keys(result.body.data)).toEqual(["credentials"]);
  expect(Object.keys(result.body.data.credentials).sort()).toEqual([
    "email",
    "temporaryPassword",
  ]);
  await me(old).expect(401);
  await login(user.email, secret).expect(401);
  const next = await login(
    user.email,
    result.body.data.credentials.temporaryPassword,
  ).expect(200);
  expect(next.body.data.user.mustChangePassword).toBe(true);
  expect((await User.findById(user.id))?.passwordChangedAt).toBeInstanceOf(
    Date,
  );
  safe(await get("/" + user.id));
});
test("reset requests rate limited per administrator", async () => {
  const path = "/" + adminId + "/reset-password";
  for (let i = 0; i < 10; i++) await post(path, {}).expect(404);
  await post(path, {}).expect(429);
});
const endpoints = [
  ["get", ""],
  ["post", ""],
  ["get", "/summary"],
  ["get", "/departments"],
  ["get", "/id"],
  ["patch", "/id"],
  ["patch", "/id/deactivate"],
  ["patch", "/id/reactivate"],
  ["post", "/id/reset-password"],
] as const;
test.each(endpoints)(
  "%s %s enforces authentication, password change, role and CSRF",
  async (method, path) => {
    const member = await fixture();
    const restricted = await fixture("EMP-0002");
    await User.updateOne(
      { _id: restricted._id },
      { $set: { mustChangePassword: true } },
    );
    const send = (session: string, csrf = true) => {
      const req = api[method](base + path.replace("id", member.id)).set(
        "Cookie",
        session,
      );
      if (csrf) req.set(headers);
      return method === "get" ? req : req.send({});
    };
    await send("").expect(401);
    await send(cookieName + "=invalid").expect(401);
    const expired = jwt.sign(
      { tokenVersion: 0, iat: Math.floor(Date.now() / 1000) - 120 },
      auth.JWT_SECRET,
      {
        subject: adminId,
        issuer: "workpulse-api",
        audience: "workpulse-web",
        expiresIn: 60,
      },
    );
    await send(cookieName + "=" + expired).expect(401);
    await send(token(adminId, 1)).expect(401);
    await send(token(member.id)).expect(403);
    expect((await send(token(restricted.id)).expect(403)).body.code).toBe(
      "PASSWORD_CHANGE_REQUIRED",
    );
    if (method !== "get") await send(admin, false).expect(403);
  },
);
