"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ArrowLeft, KeyRound } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar } from "./identity";
import { Greeting } from "./clock";
import { workspace, password } from "./navigation";

function DayDial() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 340 260"
      className="pointer-events-none absolute -right-4 -bottom-5 w-28 text-primary sm:static sm:w-64 sm:shrink-0 xl:w-80"
    >
      <g transform="translate(192 133)" fill="none" stroke="currentColor">
        <circle r="119" opacity=".15" />
        <circle r="87" stroke="var(--lime)" strokeWidth="28" />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 6 + ")"}
            d={i % 5 ? "M0 -106v5" : "M0 -110v16"}
            opacity={i % 5 ? 0.45 : 1}
            strokeWidth={i % 5 ? 1 : 2}
          />
        ))}
        <path
          d="M-180 0h48l11 -10 14 10h34l15 32 22 -90 25 86 14 -28h45l21 -39"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx="69" cy="-39" r="7" fill="currentColor" />
        <circle cx="-180" r="4" fill="currentColor" />
      </g>
    </svg>
  );
}
export function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;
  const { admin, items } = workspace(user);
  return (
    <>
      <section className="relative flex min-h-48 items-center justify-between overflow-hidden rounded-xl bg-accent px-5 pt-5 pb-16 text-primary sm:min-h-64 sm:py-5 lg:px-9">
        <div>
          <Greeting name={user.fullName} />
          <p className="mt-3 text-sm sm:text-base">
            Here&apos;s your workspace for today.
          </p>
          {!admin && (
            <p className="mt-4 text-sm font-semibold wrap-anywhere">
              {[user.department, user.designation].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <DayDial />
      </section>
      <h2 className="mt-5 mb-3 text-xl sm:mt-11">Quick access</h2>
      <div className="divide-y border-y">
        {items.slice(1, 4).map(({ href, icon: Icon, label, description }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-3 py-3 transition-colors hover:bg-card sm:gap-6 sm:px-3 sm:py-6"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-md border bg-card text-primary transition-colors group-hover:bg-lime">
              <Icon size={21} />
            </span>
            <div className="flex flex-1 flex-col gap-1 xl:flex-row xl:items-center">
              <h3 className="xl:w-56">
                {label === "History" ? "Attendance History" : label}
              </h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <ArrowUpRight
              size={20}
              className="shrink-0 text-primary transition-transform group-hover:translate-x-1"
            />
          </Link>
        ))}
      </div>
    </>
  );
}

export function Account() {
  const { user } = useAuth();
  if (!user) return null;
  const sections = [
    {
      title: "Personal information",
      fields: [
        ["Email", user.email],
        ["Phone", user.phone],
      ],
    },
    {
      title: "Employment",
      fields: [
        ["Employee ID", user.employeeId],
        ["Department", user.department],
        ["Designation", user.designation],
      ],
    },
    {
      title: "Account security",
      fields: [
        ["Account role", workspace(user).role],
        ["Status", user.isActive ? "Active" : "Inactive"],
      ],
    },
  ];
  return (
    <div className="wrap-anywhere">
      <div className="mb-8 flex items-center gap-5">
        <Avatar user={user} large />
        <div>
          <h1>{user.fullName}</h1>
          <span className="rounded-full bg-accent px-3 py-1 text-sm text-primary">
            {workspace(user).role}
          </span>
        </div>
      </div>
      {sections.map(
        ({ title, fields }) =>
          fields.some(([, value]) => value) && (
            <section
              key={title}
              className="grid gap-4 border-t py-6 md:grid-cols-3"
            >
              <h2 className="text-lg">{title}</h2>
              <dl className="grid gap-4 sm:grid-cols-2 md:col-span-2">
                {fields.map(
                  ([key, value]) =>
                    value && (
                      <div key={key}>
                        <dt className="text-sm text-muted-foreground">{key}</dt>
                        <dd className="mt-1 font-medium">{value}</dd>
                      </div>
                    ),
                )}
              </dl>
            </section>
          ),
      )}
      <Button asChild>
        <Link href={password.href}>
          <KeyRound />
          {password.label}
        </Link>
      </Button>
    </div>
  );
}
export function Module() {
  const { user } = useAuth();
  const path = usePathname();
  if (!user) return null;
  const { items, home } = workspace(user);
  const item = items.find((i) => i.href === path);
  if (!item) return null;
  return (
    <section className="rounded-xl border bg-card p-8 sm:p-12">
      <item.icon className="mb-5 size-12 rounded-md bg-accent p-3 text-primary" />
      <h1>{item.label === "History" ? "Attendance History" : item.label}</h1>
      <p className="mt-3">{item.description}</p>
      <p className="mt-2 mb-8 text-muted-foreground">
        This feature isn’t available yet.
      </p>
      <Button asChild variant="outline">
        <Link href={home.href}>
          <ArrowLeft />
          Back to Overview
        </Link>
      </Button>
    </section>
  );
}
