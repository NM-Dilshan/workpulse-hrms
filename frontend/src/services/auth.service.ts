import { z } from "zod";
import { api } from "@/lib/api";
import type { Login, Change } from "@/features/auth/schemas";
const role = z.enum(["ADMIN", "EMPLOYEE"]);
const identity = z.object({
  id: z.string(),
  role,
  mustChangePassword: z.boolean(),
});
const profile = identity.extend({
  fullName: z.string(),
  email: z.string(),
  isActive: z.literal(true),
  employeeId: z.string().nullish(),
  phone: z.string().nullish(),
  department: z.string().nullish(),
  designation: z.string().nullish(),
});
export type User = z.infer<typeof profile>;
const ok = z.object({ success: z.literal(true) });
const mutation = ok.extend({ data: z.object({ user: identity }) });
export async function getCurrentUser() {
  const response = await api.get<unknown>("/auth/me");
  return ok.extend({ data: z.object({ user: profile }) }).parse(response.data)
    .data.user;
}
export async function login(input: Login) {
  return mutation.parse((await api.post<unknown>("/auth/login", input)).data)
    .data.user;
}
export async function changePassword(input: Change) {
  return mutation.parse(
    (await api.patch<unknown>("/auth/change-password", input)).data,
  ).data.user;
}
export async function logout() {
  ok.parse((await api.post<unknown>("/auth/logout", {})).data);
}
