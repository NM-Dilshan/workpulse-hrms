import { AuthGuard } from "@/features/auth/guard";
import { AuthShell } from "@/features/auth/shell";
import { Welcome } from "@/features/auth/welcome";
export default function Page() {
  return (
    <AuthGuard role="ADMIN">
      <AuthShell>
        <Welcome />
      </AuthShell>
    </AuthGuard>
  );
}
