"use client";
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { destination } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Logout } from "./controls";
export function Welcome({ denied = false }: { denied?: boolean }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="animate-in fade-in duration-200">
      {denied ? (
        <ShieldX className="mb-5 size-10 text-primary" />
      ) : (
        <p className="mb-4 text-xs font-semibold tracking-[.15em] text-primary uppercase">
          {user.role === "ADMIN" ? "Administrator" : "Employee"}
        </p>
      )}
      <h1 className="leading-tight wrap-anywhere">
        {denied ? "Access restricted." : "Welcome back, " + user.fullName + "."}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {denied
          ? "Your account does not have permission to view this page."
          : "You’re signed in to WorkPulse."}
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href={denied ? destination(user) : "/change-password"}>
            {denied ? "Back to my dashboard" : "Change password"}
          </Link>
        </Button>
        <Logout />
      </div>
    </div>
  );
}
