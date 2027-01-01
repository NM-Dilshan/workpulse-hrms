"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/use-auth";
import { loginSchema, type Login } from "./schemas";
import { Field, Submit, FormError } from "./controls";
import { errorText } from "@/lib/api";
export function LoginForm() {
  const { login, notice } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Login>({ resolver: zodResolver(loginSchema) });
  return (
    <>
      <h1 className="text-[clamp(2rem,3.3vw,3rem)] leading-tight font-extrabold tracking-[-.05em]">
        Welcome back.
      </h1>
      <p className="mt-2 text-muted-foreground">
        Sign in to your WorkPulse account.
      </p>
      <form
        noValidate
        className="mt-9 grid gap-6"
        onSubmit={handleSubmit(async (data) => {
          try {
            await login(data);
          } catch (e) {
            setError("root", { message: errorText(e) });
          }
        })}
      >
        <FormError message={errors.root?.message || notice} />
        <Field
          label="Email address"
          autoComplete="username"
          placeholder="name@company.com"
          field={register("email")}
          error={errors.email?.message}
        />
        <Field
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          field={register("password")}
          error={errors.password?.message}
        />
        <Submit busy={isSubmitting} />
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Need access? Contact your administrator.
      </p>
    </>
  );
}
