import { User, Attendance } from "../models";
import { AppError } from "../utils/AppError";
import { generateTemporaryPassword, hashPassword } from "../utils/password";
import { nextEmployeeId } from "../utils/employee-id";
import {
  normalizeDepartment,
  type EmployeeInput,
  type ListQuery,
} from "../validators/employee.validator";

const employees = { role: "EMPLOYEE" } as const;
const fields =
  "employeeId fullName email phone department designation isActive mustChangePassword createdAt";
const details = fields + " updatedAt lastLoginAt deactivatedAt";
const target = (id: string) => ({ ...employees, _id: id });
const options = {
  returnDocument: "after",
  runValidators: true,
  projection: details,
} as const;
const changed = () =>
  new AppError(409, "Employee changed. Refresh and try again.");
type RecordFields = Pick<
  InstanceType<typeof User>,
  | "_id"
  | "employeeId"
  | "fullName"
  | "email"
  | "phone"
  | "department"
  | "designation"
  | "isActive"
  | "mustChangePassword"
  | "createdAt"
  | "updatedAt"
  | "lastLoginAt"
  | "deactivatedAt"
>;
function row(user: RecordFields) {
  const {
    employeeId,
    fullName,
    email,
    phone,
    department,
    designation,
    isActive,
    mustChangePassword,
    createdAt,
  } = user;
  return {
    id: String(user._id),
    employeeId,
    fullName,
    email,
    phone,
    department,
    designation,
    isActive,
    mustChangePassword,
    createdAt,
  };
}
function profile(user: RecordFields) {
  const { updatedAt, lastLoginAt, deactivatedAt } = user;
  return { ...row(user), ...employees, updatedAt, lastLoginAt, deactivatedAt };
}
async function find(id: string) {
  const user = await User.findOne(target(id), details + " tokenVersion").lean();
  if (!user) throw new AppError(404, "Employee not found");
  return user;
}
export async function get(id: string) {
  return profile(await find(id));
}
export async function create(input: EmployeeInput) {
  if (await User.exists({ email: input.email }))
    throw new AppError(409, "An account with this email already exists");
  const employeeId = await nextEmployeeId();
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const user = await User.create({
    ...input,
    ...employees,
    employeeId,
    passwordHash,
    isActive: true,
    mustChangePassword: true,
  });
  return {
    employee: { ...row(user), ...employees },
    credentials: { email: user.email, temporaryPassword },
  };
}
function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export async function list(q: ListQuery) {
  const { page, limit, search, status, department, sortBy, sortOrder } = q;
  const pattern = search ? new RegExp(escapeRegex(search), "i") : undefined;
  const filter = {
    ...employees,
    ...(status === "all" ? {} : { isActive: status === "active" }),
    ...(department
      ? {
          department: new RegExp(
            "^\\s*" +
              department.split(" ").map(escapeRegex).join("\\s+") +
              "\\s*$",
            "i",
          ),
        }
      : {}),
    ...(pattern
      ? {
          $or: [
            { fullName: pattern },
            { email: pattern },
            { employeeId: pattern },
          ],
        }
      : {}),
  };
  const direction = sortOrder === "asc" ? 1 : -1;
  const pageQuery = User.find(filter, fields)
    .sort({ [sortBy]: direction, _id: direction })
    .skip((page - 1) * limit)
    .limit(limit);
  // Keep EMP-10000 after EMP-9999 when the numeric suffix grows.
  if (sortBy === "employeeId")
    pageQuery.collation({ locale: "en", numericOrdering: true });
  const [users, totalItems] = await Promise.all([
    pageQuery.lean(),
    User.countDocuments(filter),
  ]);
  const totalPages = Math.ceil(totalItems / limit);
  return {
    employees: users.map(row),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
export async function edit(id: string, input: Partial<EmployeeInput>) {
  const existing = await find(id);
  const emailChanged =
    input.email !== undefined && input.email !== existing.email;
  const user = await User.findOneAndUpdate(
    { ...target(id), email: existing.email },
    { $set: input, ...(emailChanged ? { $inc: { tokenVersion: 1 } } : {}) },
    options,
  ).lean();
  if (!user) throw changed();
  return profile(user);
}
export async function setActive(id: string, active: boolean, adminId: string) {
  const existing = await find(id);
  if (existing.isActive === active) return profile(existing);
  if (
    !active &&
    (await Attendance.exists({
      employee: id,
      checkOut: null,
      approvalStatus: { $in: ["APPROVED", "PENDING"] },
    }))
  )
    throw new AppError(
      409,
      "This employee has an open attendance session. Resolve it before deactivation.",
    );
  const update = active
    ? { $set: { isActive: true, deactivatedAt: null, deactivatedBy: null } }
    : {
        $set: { isActive: false, deactivatedBy: adminId },
        $currentDate: { deactivatedAt: true },
        $inc: { tokenVersion: 1 },
      };
  const user = await User.findOneAndUpdate(
    { ...target(id), isActive: !active, tokenVersion: existing.tokenVersion },
    update,
    options,
  ).lean();
  if (user) return profile(user);
  const latest = await find(id);
  if (latest.isActive !== active) throw changed();
  return profile(latest);
}
export async function resetPassword(id: string) {
  const existing = await find(id);
  if (!existing.isActive)
    throw new AppError(
      409,
      "Reactivate this employee before resetting the password",
    );
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const user = await User.findOneAndUpdate(
    { ...target(id), isActive: true, tokenVersion: existing.tokenVersion },
    {
      $set: { passwordHash, mustChangePassword: true },
      $inc: { tokenVersion: 1 },
      $currentDate: { passwordChangedAt: true },
    },
    { ...options, projection: "email" },
  ).lean();
  if (!user) throw changed();
  return { credentials: { email: user.email, temporaryPassword } };
}
export async function departments() {
  const names = await User.distinct("department", employees);
  const unique = new Map<string, string>();
  for (const raw of names.sort()) {
    if (!raw) continue;
    const name = normalizeDepartment(raw);
    const key = name.toLowerCase();
    if (name && !unique.has(key)) unique.set(key, name);
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b, "en"));
}
export async function summary() {
  const [[counts], names] = await Promise.all([
    User.aggregate<{
      totalEmployees: number;
      activeEmployees: number;
      pendingPasswordChanges: number;
    }>([
      { $match: employees },
      {
        $group: {
          _id: null,
          totalEmployees: { $sum: 1 },
          activeEmployees: { $sum: { $cond: ["$isActive", 1, 0] } },
          pendingPasswordChanges: {
            $sum: {
              $cond: [{ $and: ["$isActive", "$mustChangePassword"] }, 1, 0],
            },
          },
        },
      },
    ]),
    departments(),
  ]);
  const {
    totalEmployees = 0,
    activeEmployees = 0,
    pendingPasswordChanges = 0,
  } = counts ?? {};
  return {
    totalEmployees,
    activeEmployees,
    inactiveEmployees: totalEmployees - activeEmployees,
    totalDepartments: names.length,
    pendingPasswordChanges,
  };
}
