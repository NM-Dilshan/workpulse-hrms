"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { WorkPulseMark, WorkPulseWordmark } from "@/components/brand/logo";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { workspace, current, password } from "./navigation";
import { Identity, Avatar } from "./identity";
import { LiveClock } from "./clock";
import {
  Profile,
  MobileNavigation,
  LogoutDialog,
  type Controls,
} from "./menus";

const key = "workpulse.sidebar";
function useSidebar() {
  const [compact, set] = useState(() => {
    try {
      return localStorage.getItem(key) === "compact";
    } catch {
      return false;
    }
  });
  function toggle() {
    set(!compact);
    try {
      localStorage.setItem(key, compact ? "expanded" : "compact");
    } catch {
      /* Session-only preference when storage is disabled. */
    }
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== "b" ||
        !matchMedia("(min-width:64rem)").matches
      )
        return;
      if (
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          e.target.closest("input,textarea,select,[role=textbox]"))
      )
        return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  return { compact, toggle };
}
function Sidebar({ user, signOut }: Controls) {
  const { compact, toggle } = useSidebar();
  const path = usePathname();
  const { items, admin, account, home } = workspace(user);
  const Toggle = compact ? PanelLeftOpen : PanelLeftClose;
  const groups = [
    { title: "Workspace", links: items.slice(0, admin ? 4 : 3) },
    { title: "Management", links: items.slice(4, admin ? 6 : 5) },
    { title: "Account", links: [account, password] },
  ];
  function hint(label: string, child: React.ReactElement) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{child}</TooltipTrigger>
        {compact && (
          <TooltipContent side="right" sideOffset={10}>
            {label}
          </TooltipContent>
        )}
      </Tooltip>
    );
  }
  return (
    <aside
      data-compact={compact}
      className="sidebar sticky top-4 hidden h-[calc(100dvh-2rem)] w-64 shrink-0 flex-col overflow-y-auto rounded-xl bg-primary p-4 text-white transition-[width] duration-200 data-[compact=true]:w-20 lg:flex"
    >
      <TooltipProvider delayDuration={200}>
        <div className="mb-5 flex items-center justify-between gap-1">
          <Link
            href={home.href}
            aria-label="WorkPulse home"
            className="flex items-center whitespace-nowrap [&_span]:text-xl"
          >
            <WorkPulseMark />
            {!compact && <WorkPulseWordmark />}
          </Link>
          <button
            onClick={toggle}
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!compact}
            aria-keyshortcuts="Control+b Meta+b"
            title="Ctrl / ⌘ + B"
            className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-primary-hover"
          >
            <Toggle size={19} />
          </button>
        </div>
        <nav aria-label="Workspace navigation" className="flex-1">
          {groups.map(({ title, links }) => (
            <div key={title} className="mb-5 space-y-1">
              {!compact && (
                <p className="mb-2 px-3 text-xs font-medium tracking-widest text-input uppercase">
                  {title}
                </p>
              )}
              {links.map((item) => (
                <div key={item.href}>
                  {hint(
                    item.label,
                    <Link
                      className="rail"
                      aria-label={item.label}
                      aria-current={current(path, item) ? "page" : undefined}
                      href={item.href}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>,
                  )}
                </div>
              ))}
              {title === "Account" &&
                hint(
                  "Sign out",
                  <button
                    className="rail"
                    aria-label="Sign out"
                    onClick={(e) => signOut(e.currentTarget)}
                  >
                    <LogOut />
                    <span>Sign out</span>
                  </button>,
                )}
            </div>
          ))}
        </nav>
        {hint(
          account.label,
          <Link
            className="flex justify-center border-t border-white/15 pt-4"
            aria-label={"View " + account.label}
            href={account.href}
          >
            {compact ? <Avatar user={user} /> : <Identity user={user} />}
          </Link>,
        )}
      </TooltipProvider>
    </aside>
  );
}
function Breadcrumbs({ user }: Pick<Controls, "user">) {
  const path = usePathname();
  const { items, home, admin } = workspace(user);
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
    >
      <Link className="hover:underline" href={home.href}>
        {admin ? "Workspace" : "Employee Workspace"}
      </Link>
      {items
        .filter((i) => current(path, i))
        .map((i) => (
          <span
            key={i.href}
            className="flex items-center gap-2 font-semibold text-primary"
          >
            <ChevronRight size={14} />
            {path === i.href ? (
              <span aria-current="page">{i.label}</span>
            ) : (
              <Link href={i.href}>{i.label}</Link>
            )}
          </span>
        ))}
    </nav>
  );
}
export function ApplicationShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!user) return null;
  const controls = {
    user,
    signOut: (button: HTMLButtonElement | null) => {
      trigger.current = button;
      setConfirm(true);
    },
  };
  return (
    <div className="flex min-h-dvh lg:p-4">
      <a
        href="#content"
        className="sr-only z-50 bg-card focus:not-sr-only focus:fixed focus:p-4"
      >
        Skip to content
      </a>
      <Sidebar {...controls} />
      <div className="mx-auto min-w-0 flex-1 px-5 sm:px-8 lg:max-w-[1440px]">
        <header className="flex h-16 items-center justify-between gap-3 border-b sm:h-20">
          <div className="hidden lg:block">
            <Breadcrumbs user={user} />
          </div>
          <Link
            href={workspace(user).home.href}
            className="flex items-center gap-2 text-primary lg:hidden [&_img]:size-9 [&_span]:text-lg"
          >
            <WorkPulseMark />
            <WorkPulseWordmark />
          </Link>
          <div className="flex items-center gap-3 sm:gap-6">
            <LiveClock />
            <Profile {...controls} />
          </div>
        </header>
        <div className="mt-3 lg:hidden">
          <Breadcrumbs user={user} />
        </div>
        <main
          id="content"
          tabIndex={-1}
          className="pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pt-5 lg:py-9"
        >
          {children}
        </main>
      </div>
      <MobileNavigation {...controls} />
      {confirm && (
        <LogoutDialog trigger={trigger} close={() => setConfirm(false)} />
      )}
    </div>
  );
}
