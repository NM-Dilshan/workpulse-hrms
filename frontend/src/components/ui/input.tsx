"use client";
import { Eye, EyeOff } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type InputProps = React.ComponentProps<"input"> & {
  leadingIcon?: React.ReactNode;
  togglePassword?: boolean;
};
function Input({
  className,
  type,
  leadingIcon,
  togglePassword = false,
  ...props
}: InputProps) {
  const [visible, setVisible] = React.useState(false);
  const toggle = togglePassword && type === "password";
  return (
    <div className="relative w-full">
      {leadingIcon && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground [&_svg]:size-4"
        >
          {leadingIcon}
        </span>
      )}
      <input
        type={toggle && visible ? "text" : type}
        data-slot="input"
        className={cn(
          "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-card file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
          leadingIcon && "pl-10",
          toggle && "pr-12",
          className,
        )}
        {...props}
      />
      {toggle && (
        <button
          type="button"
          disabled={props.disabled}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-primary transition-colors duration-150 hover:bg-secondary aria-pressed:bg-secondary"
          aria-label={
            (visible ? "Hide " : "Show ") +
            (props["aria-label"] ?? "password").toLowerCase()
          }
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
}

export { Input };
