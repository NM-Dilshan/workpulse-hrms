import type { User } from "@/services/auth.service";
import { workspace } from "./navigation";
export function Avatar({
  user,
  large = false,
}: {
  user: User;
  large?: boolean;
}) {
  const words = user.fullName.trim().split(/\s+/);
  const initials =
    (Array.from(words[0])[0] ?? "") +
    (words.length > 1 ? Array.from(words.at(-1)!)[0] : "");
  return (
    <span
      aria-hidden
      className={
        "grid shrink-0 place-items-center rounded-full bg-lime font-heading font-extrabold text-primary " +
        (large ? "size-20 text-2xl" : "size-10 text-sm")
      }
    >
      {initials.toUpperCase() || "W"}
    </span>
  );
}
export function Identity({
  user,
  detail = false,
}: {
  user: User;
  detail?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      <Avatar user={user} />
      <div className={detail ? "min-w-0 wrap-anywhere" : "min-w-0 truncate"}>
        <strong>{user.fullName}</strong>
        {detail && <p>{user.email}</p>}
        <p className="text-xs opacity-85">
          {workspace(user).role}
          {detail && user.employeeId && " · " + user.employeeId}
        </p>
      </div>
    </div>
  );
}
