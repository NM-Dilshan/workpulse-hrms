import { z } from "zod";
import { email } from "./auth.validator";
import { AppError } from "../utils/AppError";
export const normalizeDepartment = (s: string) =>
  s.trim().replace(/\s+/gu, " ");
const label = z.string().trim().min(1).max(100);
const department = label.transform(normalizeDepartment);
export const createBody = z.strictObject({
  fullName: label
    .min(2)
    .regex(/^(?=.*\p{L})[\p{L}\p{M}\p{Zs}.'’-]+$/u, "Enter a valid name"),
  email,
  phone: z
    .string()
    .trim()
    .max(40)
    .refine(
      (v) =>
        /^\+?[\d ()-]+$/.test(v) && /^\d{7,15}$/.test(v.replace(/\D/g, "")),
      "Use 7 to 15 digits with an optional international prefix",
    ),
  department,
  designation: label,
});
export const editBody = createBody
  .partial()
  .refine(
    (v) => Object.keys(v).length > 0,
    "Supply at least one employee field",
  );
export const empty = z.strictObject({});
const positive = z
  .string()
  .regex(/^[1-9]\d*$/, "Use a positive integer")
  .transform(Number)
  .pipe(z.int().positive());
export const listQuery = z.strictObject({
  page: positive.pipe(z.number().max(1000000)).default(1),
  limit: positive.pipe(z.number().max(100)).default(10),
  search: z.string().trim().max(100).optional(),
  department: department.optional(),
  status: z.enum(["active", "inactive", "all"]).default("all"),
  sortBy: z
    .enum([
      "fullName",
      "employeeId",
      "email",
      "department",
      "designation",
      "createdAt",
    ])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type EmployeeInput = z.infer<typeof createBody>;
export type ListQuery = z.infer<typeof listQuery>;
export function parse<T>(schema: z.ZodType<T>, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  if (issue.code === "unrecognized_keys")
    throw new AppError(400, "Unexpected request properties");
  const field = issue.path[0];
  const message =
    issue.code === "invalid_type"
      ? "Expected a string"
      : issue.code === "invalid_value"
        ? "Unsupported value"
        : issue.message;
  throw new AppError(400, field ? String(field) + ": " + message : message);
}
export function employeeId(value: unknown) {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value))
    throw new AppError(400, "Invalid employee ID");
  return value;
}
