import { AuthGuard } from "@/features/auth/guard";
import { AuthShell } from "@/features/auth/shell";
import { LoginForm } from "@/features/auth/login-form";
export default function Page() {
  return (
    <AuthGuard>
      <AuthShell>
        <LoginForm />
      </AuthShell>
    </AuthGuard>
  );
}
