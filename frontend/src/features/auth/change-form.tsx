"use client";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Circle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { changeSchema, rules, type Change } from "./schemas";
import { Field, Submit, Logout, FormError } from "./controls";
import { errorText } from "@/lib/api";
import Link from "next/link";
import { destination } from "@/providers/auth-provider";
export function ChangeForm() {
  const { user, changePassword } = useAuth();
  const first = user?.mustChangePassword;
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isValid, isSubmitting, dirtyFields, touchedFields },
  } = useForm<Change>({
    resolver: zodResolver(changeSchema),
    mode: "onChange",
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const value = useWatch({ control, name: "newPassword" }) ?? "";
  return (
    <>
      <h1 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-tight tracking-[-.045em]">
        {first ? "Create your new password." : "Change your password."}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {first
          ? "For your first sign-in, replace your temporary password with a password only you know."
          : "Choose a new password for your WorkPulse account."}
      </p>
      <form
        noValidate
        className="mt-6 grid gap-4"
        onSubmit={handleSubmit(async (data) => {
          try {
            await changePassword(data);
          } catch (e) {
            setError("root", { message: errorText(e) });
          }
        })}
      >
        <FormError message={errors.root?.message} />
        <Field
          label={first ? "Temporary password" : "Current password"}
          autoComplete="current-password"
          placeholder={
            first ? "Enter temporary password" : "Enter current password"
          }
          field={register("currentPassword", { deps: ["newPassword"] })}
          error={errors.currentPassword?.message}
        />
        <Field
          label="New password"
          autoComplete="new-password"
          placeholder="Enter new password"
          field={register("newPassword", { deps: ["confirmPassword"] })}
          error={
            dirtyFields.newPassword || touchedFields.newPassword
              ? errors.newPassword?.message
              : undefined
          }
        />
        <ul
          id="requirements"
          aria-live="polite"
          className="grid grid-cols-2 gap-x-3 gap-y-2 text-[.8125rem] leading-5"
        >
          {rules.map(([label, check]) => {
            const met = !!value && check(value);
            const Icon = met ? CheckCircle2 : Circle;
            return (
              <li
                key={label}
                className={
                  "flex items-start gap-2 " +
                  (met ? "text-success-ink" : "text-muted-foreground")
                }
              >
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  <span className="sr-only">
                    {met ? "Met: " : "Required: "}
                  </span>
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
        <Field
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter new password"
          field={register("confirmPassword")}
          error={
            dirtyFields.confirmPassword || touchedFields.confirmPassword
              ? errors.confirmPassword?.message
              : undefined
          }
        />
        <Submit busy={isSubmitting} change disabled={!isValid} />
      </form>
      <div className="mt-3 flex items-center justify-center gap-6">
        {!first && (
          <Link
            className="text-sm font-medium underline"
            href={destination(user)}
          >
            Cancel
          </Link>
        )}
        <Logout disabled={isSubmitting} />
      </div>
    </>
  );
}
