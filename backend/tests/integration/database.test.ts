import { Types } from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import { app } from "../../src/app";
import {
  User,
  Attendance,
  OfficeSettings,
  Notification,
} from "../../src/models";
import { startTestDatabase, stopTestDatabase } from "../helpers/database";
jest.setTimeout(1800000);
const id = () => new Types.ObjectId();
const hash = bcrypt.hashSync(randomUUID(), 4);
const admin = () => ({
  fullName: "Test Admin",
  email: id() + "@example.org",
  role: "ADMIN" as const,
  passwordHash: hash,
});
const employee = () => ({
  ...admin(),
  role: "EMPLOYEE" as const,
  employeeId: "emp-" + id(),
  fullName: " ටෙස්ට් User ",
  phone: "0771234567",
  department: "Testing",
  designation: "Engineer",
});
const start = new Date("2026-01-02T03:00Z");
const end = new Date("2026-01-02T04:00Z");
const session = () => ({
  employee: id(),
  attendanceType: "STANDARD" as const,
  approvalStatus: "APPROVED" as const,
  checkIn: start,
});
const pending = () => ({
  ...session(),
  attendanceType: "MANUAL" as const,
  approvalStatus: "PENDING" as const,
  requestReason: "No signal",
});
const review = () => ({ reviewedBy: id(), reviewedAt: end });
const notice = () => ({
  title: "Test",
  message: "Test message",
  type: "SYSTEM" as const,
  recipient: id(),
});
const invalid = { name: "ValidationError" };
const duplicate = { code: 11000 };

test("disconnected readiness is sanitized", async () => {
  const { body } = await request(app).get("/api/ready").expect(503);
  expect(body).toEqual({
    database: "disconnected",
    message: "Database unavailable",
    success: false,
    timestamp: expect.any(String),
  });
});
describe("isolated MongoDB", () => {
  beforeAll(startTestDatabase);
  afterAll(stopTestDatabase);
  test("ready after ping with only public fields", async () => {
    const { body } = await request(app).get("/api/ready").expect(200);
    expect(body).toEqual({
      success: true,
      message: "WorkPulse API is ready",
      database: "connected",
      timestamp: new Date(body.timestamp).toISOString(),
    });
  });
  test("employee normalization and defaults", async () => {
    const data = employee();
    const user = await User.create(data);
    expect(user.employeeId).toBe(data.employeeId.toUpperCase());
    expect(user.fullName).toBe(data.fullName.trim());
    expect(user.phone).toBe(data.phone);
    expect(user.isActive).toBe(true);
    expect(user.mustChangePassword).toBe(true);
  });
  test("admins can omit identifiers repeatedly", async () => {
    await User.create([admin(), admin()]);
  });
  test.each(["phone", "employeeId", "department", "designation"])(
    "employee requires %s",
    async (key) => {
      await expect(
        User.create({ ...employee(), [key]: undefined }),
      ).rejects.toMatchObject(invalid);
    },
  );
  test.each([
    { email: "bad" },
    { role: "GUEST" },
    { phone: "invalid" },
    { tokenVersion: -1 },
    { passwordHash: "plaintext" },
  ])("invalid user %j", async (patch) => {
    await expect(
      User.create({ ...employee(), ...(patch as Record<string, unknown>) }),
    ).rejects.toMatchObject(invalid);
  });
  test("unknown user fields rejected", () => {
    expect(() => new User({ ...admin(), extra: true })).toThrow();
  });
  test.each([false, true])("unique email normalized=%s", async (normalize) => {
    const { email } = await User.create(admin());
    await expect(
      User.create({
        ...admin(),
        email: normalize ? " " + email.toUpperCase() + " " : email,
      }),
    ).rejects.toMatchObject(duplicate);
  });
  test("unique employee ID", async () => {
    const user = await User.create(employee());
    await expect(
      User.create({ ...employee(), employeeId: user.employeeId }),
    ).rejects.toMatchObject(duplicate);
  });
  test("secret excluded from queries and serialization", async () => {
    const user = await User.create(employee());
    expect((await User.findById(user.id).lean())?.passwordHash).toBeUndefined();
    const selected = await User.findById(user.id)
      .select("+passwordHash")
      .orFail();
    expect(selected.passwordHash === hash).toBe(true);
    expect(selected.toObject()).not.toHaveProperty("passwordHash");
    expect(JSON.parse(JSON.stringify(selected))).not.toHaveProperty(
      "passwordHash",
    );
  });
  test("standard session starts open", async () => {
    expect((await Attendance.create(session())).checkOut).toBeNull();
  });
  test("multiple completed sessions in one day", async () => {
    const data = session();
    await Attendance.create({ ...data, checkOut: end });
    await Attendance.create({
      ...data,
      checkIn: end,
      checkOut: new Date(+end + 3600000),
    });
    expect(await Attendance.countDocuments({ employee: data.employee })).toBe(
      2,
    );
  });
  test.each([start, new Date(+start - 1)])(
    "invalid checkout %s",
    async (checkOut) => {
      await expect(
        Attendance.create({ ...session(), checkOut }),
      ).rejects.toMatchObject(invalid);
    },
  );
  test.each([
    [false, false],
    [true, true],
    [true, false],
    [false, true],
  ])("open conflicts pending=%s then %s", async (first, second) => {
    const { employee } = await Attendance.create(first ? pending() : session());
    await expect(
      Attendance.create({ ...(second ? pending() : session()), employee }),
    ).rejects.toMatchObject(duplicate);
  });
  test("concurrent inserts have exactly one winner", async () => {
    const data = session();
    const results = await Promise.allSettled([
      Attendance.create(data),
      Attendance.create({ ...pending(), employee: data.employee }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: 11000, keyPattern: { employee: 1 } },
    });
    expect(await Attendance.countDocuments({ employee: data.employee })).toBe(
      1,
    );
  });
  test("different employees can open sessions", async () => {
    await Promise.all([
      Attendance.create(session()),
      Attendance.create(session()),
    ]);
  });
  test("checkout while pending releases slot and review preserves dates", async () => {
    const doc = await Attendance.create(pending());
    doc.checkOut = end;
    await doc.save();
    await Attendance.create({
      ...session(),
      employee: doc.employee,
      checkIn: end,
    });
    doc.set({ ...review(), approvalStatus: "APPROVED" });
    await doc.save();
    expect(doc.checkIn).toEqual(start);
    expect(doc.checkOut).toEqual(end);
  });
  test("rejection releases open slot", async () => {
    const doc = await Attendance.create(pending());
    doc.set({
      ...review(),
      approvalStatus: "REJECTED",
      rejectionReason: "Invalid request",
    });
    await doc.save();
    await Attendance.create({ ...session(), employee: doc.employee });
  });
  const location = { latitude: 1, longitude: 2 };
  test("review requires both metadata fields and a rejection reason", async () => {
    const doc = await Attendance.create(pending());
    doc.set({ approvalStatus: "REJECTED", reviewedAt: end });
    await expect(doc.validate()).rejects.toMatchObject({
      errors: {
        reviewedAt: expect.anything(),
        rejectionReason: expect.anything(),
      },
    });
  });
  test("review cannot rewrite a completed session", async () => {
    const doc = await Attendance.create({ ...pending(), checkOut: end });
    doc.set({ ...review(), approvalStatus: "APPROVED", checkOut: null });
    await expect(doc.save()).rejects.toMatchObject(invalid);
  });
  test.each([
    { approvalStatus: "APPROVED", ...review() },
    { attendanceType: "REMOTE", location, requestReason: " " },
    { attendanceType: "REMOTE" },
    { location: { ...location, latitude: 91 } },
    { location: { ...location, longitude: -181 } },
    { location: { ...location, accuracyMeters: -1 } },
    { location: { ...location, officeRadiusMeters: 0 } },
    { approvalStatus: "REJECTED", ...review() },
    { approvalStatus: "APPROVED", reviewedAt: end },
    { reviewedBy: id() },
    { reviewedAt: end },
    { requestReason: "" },
  ])("invalid request %j", async (patch) => {
    await expect(
      Attendance.create({
        ...pending(),
        ...(patch as Record<string, unknown>),
      }),
    ).rejects.toMatchObject(invalid);
  });
  test("office attendance requires location", async () => {
    await expect(
      Attendance.create({ ...session(), attendanceType: "OFFICE" }),
    ).rejects.toMatchObject(invalid);
  });
  test("remote location has no subdocument ID", async () => {
    const doc = await Attendance.create({
      ...pending(),
      attendanceType: "REMOTE",
      location,
    });
    expect(doc.location).not.toHaveProperty("_id");
  });
  test("single global configuration defaults to disabled", async () => {
    const settings = await OfficeSettings.create({});
    try {
      expect(settings.geofencingEnabled).toBe(false);
      expect(settings.latitude).toBeNull();
      expect(settings.longitude).toBeNull();
      expect(settings.timezone).toBe("Asia/Colombo");
      await expect(OfficeSettings.create({})).rejects.toMatchObject(duplicate);
    } finally {
      await settings.deleteOne();
    }
  });
  test.each([
    { geofencingEnabled: true, officeName: "Office" },
    { geofencingEnabled: true, ...location },
    { latitude: -91 },
    { longitude: 181 },
    { radiusMeters: 9 },
    { radiusMeters: 10001 },
    { maxAccuracyMeters: 0 },
    { timezone: "Invalid/Zone" },
  ])("invalid settings %j", async (data) => {
    await expect(OfficeSettings.create(data)).rejects.toMatchObject(invalid);
  });
  test("unread notification can be marked read", async () => {
    const doc = await Notification.create(notice());
    expect(doc.isRead).toBe(false);
    expect(doc.readAt).toBeNull();
    doc.set({ isRead: true, readAt: end });
    await doc.save();
  });
  test.each([
    { type: "UNKNOWN" },
    { recipient: null },
    { isRead: true },
    { readAt: end },
  ])("invalid notification %j", async (patch) => {
    await expect(
      Notification.create({
        ...notice(),
        ...(patch as Record<string, unknown>),
      }),
    ).rejects.toMatchObject(invalid);
  });
});
