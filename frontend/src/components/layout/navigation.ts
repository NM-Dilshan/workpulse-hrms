import {
  LayoutDashboard,
  UsersRound,
  CalendarCheck,
  ChartColumn,
  ClipboardCheck,
  MapPin,
  UserRound,
  Clock3,
  CalendarDays,
  ClipboardList,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import type { User } from "@/services/auth.service";

export type Item = {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
};
function item(
  href: string,
  label: string,
  icon: LucideIcon,
  description = "",
): Item {
  return { href, label, icon, description };
}
export const password = item("/change-password", "Change Password", KeyRound);
export const navigation = {
  ADMIN: [
    item("/admin/dashboard", "Overview", LayoutDashboard),
    item(
      "/admin/employees",
      "Employees",
      UsersRound,
      "Find team members and their employment details.",
    ),
    item(
      "/admin/attendance",
      "Attendance",
      CalendarCheck,
      "Review daily attendance across your team.",
    ),
    item(
      "/admin/reports",
      "Reports",
      ChartColumn,
      "Explore monthly attendance summaries.",
    ),
    item(
      "/admin/requests",
      "Requests",
      ClipboardCheck,
      "Review remote attendance requests.",
    ),
    item(
      "/admin/office-settings",
      "Office Settings",
      MapPin,
      "Manage office location and attendance boundaries.",
    ),
    item("/admin/account", "My Account", UserRound),
  ],
  EMPLOYEE: [
    item("/employee/dashboard", "Overview", LayoutDashboard),
    item(
      "/employee/attendance",
      "My Attendance",
      Clock3,
      "Record the start and end of your workday.",
    ),
    item(
      "/employee/history",
      "History",
      CalendarDays,
      "Review your attendance history by date.",
    ),
    item(
      "/employee/profile",
      "My Profile",
      UserRound,
      "View your personal and employment details.",
    ),
    item(
      "/employee/requests",
      "My Requests",
      ClipboardList,
      "Follow your remote attendance requests.",
    ),
  ],
} satisfies Record<User["role"], Item[]>;
export function current(path: string, item: Item) {
  return path === item.href || path.startsWith(item.href + "/");
}
export function workspace(user: User) {
  const items = navigation[user.role];
  const admin = user.role === "ADMIN";
  return {
    items,
    admin,
    role: admin ? "Administrator" : "Employee",
    account: items[admin ? 6 : 3],
    home: items[0],
  };
}
