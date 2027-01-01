"use client";
import { useState } from "react";
import { LockKeyhole, Mail, ArrowRight, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { errorText } from "@/lib/api";
import type { UseFormRegisterReturn } from "react-hook-form";

export function Field({
  label,
  field,
  error,
  placeholder,
  autoComplete,
}: {
  label: string;
  field: UseFormRegisterReturn;
  error?: string;
  placeholder: string;
  autoComplete: "username" | "current-password" | "new-password";
}) {
  const email = autoComplete === "username";
  const id = field.name;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="font-semibold">
        {label}
      </Label>
      <Input
        {...field}
        id={id}
        aria-label={label}
        autoComplete={autoComplete}
        type={email ? "email" : "password"}
        togglePassword={!email}
        leadingIcon={email ? <Mail /> : <LockKeyhole />}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={
          error
            ? id + "-error"
            : id === "newPassword"
              ? "requirements"
              : undefined
        }
        className="h-[52px] pl-11 shadow-none duration-200 focus-visible:ring-2 focus-visible:ring-primary/20"
      />
      {error && (
        <p
          className="animate-in fade-in text-sm text-danger-ink duration-150"
          role="alert"
          id={id + "-error"}
        >
          {error}
        </p>
      )}
    </div>
  );
}
export function FormError({ message }: { message?: string }) {
  return message ? (
    <p
      role="alert"
      className="rounded-sm bg-danger-soft px-4 py-3 text-sm text-danger-ink"
    >
      {message}
    </p>
  ) : null;
}
export function Submit({
  busy,
  change = false,
  disabled = false,
}: {
  busy: boolean;
  change?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="submit"
      loading={busy}
      disabled={disabled}
      className="group h-[52px] w-full text-base font-semibold"
    >
      {busy
        ? change
          ? "Updating password..."
          : "Signing in..."
        : change
          ? "Save new password"
          : "Sign in"}
      {!busy && (
        <ArrowRight
          aria-hidden
          className="size-5 transition-transform duration-200 group-hover:translate-x-1"
        />
      )}
    </Button>
  );
}
export function Logout({ disabled = false }: { disabled?: boolean }) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="grid justify-items-center gap-2">
      <FormError message={error} />
      <Button
        type="button"
        loading={busy}
        disabled={disabled}
        variant="ghost"
        onClick={async () => {
          setBusy(true);
          try {
            await logout();
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {!busy && <LogOut />}
        {error ? "Retry logout" : "Log out"}
      </Button>
    </div>
  );
}
