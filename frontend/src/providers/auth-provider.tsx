"use client";
import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import * as service from "@/services/auth.service";
import type { Login, Change } from "@/features/auth/schemas";
import { ApiError } from "@/lib/api";
type User = service.User;
type Status =
  | "initializing"
  | "authenticated"
  | "unauthenticated"
  | "password-required"
  | "connection-error";
type Auth = {
  user: User | null;
  authenticationStatus: Status;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: Login) => Promise<void>;
  changePassword: (data: Change) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  notice: string;
};
export const AuthContext = createContext<Auth | null>(null);
export function destination(user: User | null) {
  return !user
    ? "/login"
    : user.mustChangePassword
      ? "/change-password"
      : user.role === "ADMIN"
        ? "/admin/dashboard"
        : "/employee/dashboard";
}
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("initializing");
  const [notice, setNotice] = useState("");
  const generation = useRef(0);
  const busy = useRef(false);
  const active = useRef(false);
  const apply = useCallback((profile: User | null) => {
    active.current = !!profile;
    setUser(profile);
    setStatus(
      !profile
        ? "unauthenticated"
        : profile.mustChangePassword
          ? "password-required"
          : "authenticated",
    );
  }, []);
  const refreshUser = useCallback(async () => {
    if (busy.current) return;
    const id = ++generation.current;
    try {
      const profile = await service.getCurrentUser();
      if (id === generation.current) apply(profile);
    } catch (error) {
      if (id !== generation.current) return;
      if (error instanceof ApiError && error.status === 401) {
        if (active.current) setNotice(error.message);
        apply(null);
      } else {
        setStatus("connection-error");
        setUser(null);
      }
    }
  }, [apply]);
  useEffect(() => {
    const restore = () => {
      if (!document.hidden) void refreshUser();
    };
    const timer = setTimeout(restore, 0);
    const pageshow = (event: PageTransitionEvent) => {
      if (event.persisted) restore();
    };
    window.addEventListener("pageshow", pageshow);
    document.addEventListener("visibilitychange", restore);
    return () => {
      clearTimeout(timer);

      window.removeEventListener("pageshow", pageshow);
      document.removeEventListener("visibilitychange", restore);
    };
  }, [refreshUser]);
  async function mutate(
    action: "login" | "change" | "logout",
    run: () => Promise<{ id: string } | void>,
  ) {
    if (busy.current) return;
    busy.current = true;
    generation.current++;
    setNotice("");
    let confirmed = false;
    try {
      const result = await run();
      confirmed = true;
      if (!result) {
        apply(null);
        router.replace("/login");
        return;
      }
      const profile = await service.getCurrentUser();
      if (profile.id !== result.id) throw new ApiError(401);
      apply(profile);
      if (action === "change") toast.success("Password changed successfully.");
      router.replace(destination(profile));
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        (action !== "login" || confirmed)
      ) {
        apply(null);
        setNotice(error.message);
        router.replace("/login");
      } else if (
        error instanceof ApiError &&
        error.status === 403 &&
        active.current
      ) {
        if (error.code === "PASSWORD_CHANGE_REQUIRED") {
          setUser((old) => old && { ...old, mustChangePassword: true });
          setStatus("password-required");
          router.replace("/change-password");
        } else router.replace("/unauthorized");
      } else if (confirmed) {
        setStatus("connection-error");
        setUser(null);
      } else throw error;
    } finally {
      busy.current = false;
    }
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        authenticationStatus: status,
        isAuthenticated: !!user,
        isLoading: status === "initializing",
        notice,
        refreshUser,
        login: (data) => mutate("login", () => service.login(data)),
        changePassword: (data) =>
          mutate("change", () => service.changePassword(data)),
        logout: () => mutate("logout", service.logout),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
