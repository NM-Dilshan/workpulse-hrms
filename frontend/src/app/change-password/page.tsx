import { AuthGuard } from "@/features/auth/guard";
import { AuthShell } from "@/features/auth/shell";
import { ChangeForm } from "@/features/auth/change-form";
export default function Page() {
  return (
    <AuthGuard>
      <AuthShell>
        <ChangeForm />
      </AuthShell>
    </AuthGuard>
  );
}
