export const roles = ["ADMIN", "EMPLOYEE"] as const;
export const attendanceTypes = [
  "STANDARD",
  "OFFICE",
  "REMOTE",
  "MANUAL",
] as const;
export const approvalStatuses = ["PENDING", "APPROVED", "REJECTED"] as const;
export const notificationTypes = [
  "ATTENDANCE_REQUEST",
  "ATTENDANCE_APPROVED",
  "ATTENDANCE_REJECTED",
  "ACCOUNT_CREATED",
  "SYSTEM",
] as const;
export type Role = (typeof roles)[number];
export type AttendanceType = (typeof attendanceTypes)[number];
export type ApprovalStatus = (typeof approvalStatuses)[number];
export type NotificationType = (typeof notificationTypes)[number];
