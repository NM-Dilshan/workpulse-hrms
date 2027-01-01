"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { destination } from "@/providers/auth-provider";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/logo";
export function AuthGuard({
  children,
  role,
}: {
  children?: React.ReactNode;
  role?: "ADMIN" | "EMPLOYEE";
}) {
  const { authenticationStatus: status, user, refreshUser } = useAuth();
  const [retry, setRetry] = useState(false);
  const router = useRouter();
  const path = usePathname();
  const target =
    status === "initializing" || status === "connection-error"
      ? null
      : !user || user.mustChangePassword || path === "/" || path === "/login"
        ? destination(user)
        : role && role !== user.role
          ? "/unauthorized"
          : path;
  useEffect(() => {
    if (target && target !== path) router.replace(target);
  }, [target, path, router]);
  if (status === "connection-error")
    return (
      <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6 text-center">
        <BrandLogo />
        <p role="alert">
          We couldn&apos;t connect to the server. Please try again.
        </p>
        <Button
          loading={retry}
          onClick={async () => {
            setRetry(true);
            await refreshUser();
            setRetry(false);
          }}
        >
          Retry
        </Button>
      </main>
    );
  if (!target || target !== path)
    return (
      <main
        role="status"
        className="flex min-h-svh items-center justify-center gap-3 text-primary"
      >
        <LoadingSpinner />
        Checking your session…
      </main>
    );
  return children;
}
