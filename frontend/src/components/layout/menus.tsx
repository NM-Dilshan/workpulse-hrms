import Link from "next/link";
import { useState, type RefObject } from "react";
import { ChevronDown, LogOut, Ellipsis } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { errorText } from "@/lib/api";
import type { User } from "@/services/auth.service";
import { workspace, password, current } from "./navigation";
import { Avatar, Identity } from "./identity";
import { usePathname } from "next/navigation";
export type Controls = {
  user: User;
  signOut: (button: HTMLButtonElement | null) => void;
};
export function Profile({ user, signOut }: Controls) {
  const { account } = workspace(user);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id="profile-trigger"
        aria-label="Open profile menu"
        className="flex h-11 items-center gap-2 rounded-full"
      >
        <Avatar user={user} />
        <ChevronDown className="hidden sm:block" size={16} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="w-76 max-w-[90vw] rounded-lg p-2"
      >
        <div className="p-3">
          <Identity user={user} detail />
        </div>
        <DropdownMenuSeparator />
        {[account, password].map((item) => (
          <DropdownMenuItem key={item.href} asChild className="min-h-11">
            <Link href={item.href}>
              <item.icon />
              {item.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-11 text-danger-ink"
          onSelect={() => signOut(document.querySelector("#profile-trigger"))}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function MobileNavigation({ user, signOut }: Controls) {
  const path = usePathname();
  const { items, account } = workspace(user);
  const more = items.slice(4);
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-2 bottom-[calc(.5rem+env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-lg grid-cols-5 rounded-xl bg-primary p-1.5 text-white shadow-lg lg:hidden"
    >
      {items.slice(0, 4).map((item) => (
        <Link
          className="dock"
          href={item.href}
          key={item.href}
          aria-current={current(path, item) ? "page" : undefined}
        >
          <item.icon size={20} />
          {item.label.replace("My ", "")}
        </Link>
      ))}
      <Sheet>
        <SheetTrigger
          id="more-trigger"
          className="dock"
          aria-current={more.some((i) => current(path, i)) ? "page" : undefined}
        >
          <Ellipsis size={20} />
          More
        </SheetTrigger>
        <SheetContent className="overflow-y-auto p-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          <SheetTitle>More</SheetTitle>
          <SheetDescription className="sr-only">
            Workspace and account navigation
          </SheetDescription>
          <Identity user={user} detail />
          <nav aria-label="More destinations" className="mt-4 border-t pt-3">
            {[...new Set([...more, account, password])].map((item) => (
              <SheetClose key={item.href} asChild>
                <Link
                  className="rail hover:bg-secondary aria-current:bg-accent"
                  aria-current={current(path, item) ? "page" : undefined}
                  href={item.href}
                >
                  <item.icon />
                  {item.label}
                </Link>
              </SheetClose>
            ))}
            <SheetClose
              className="rail text-danger-ink"
              onClick={() => signOut(document.querySelector("#more-trigger"))}
            >
              <LogOut />
              Sign out
            </SheetClose>
          </nav>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
export function LogoutDialog({
  trigger,
  close,
}: {
  trigger: RefObject<HTMLButtonElement | null>;
  close: () => void;
}) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of WorkPulse?</AlertDialogTitle>
          <AlertDialogDescription>
            This signs you out on all devices. You&apos;ll need to sign in again
            to access your workspace.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-danger-ink">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button loading={busy} onClick={submit}>
            {busy ? "Signing out…" : error ? "Retry logout" : "Sign out"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
