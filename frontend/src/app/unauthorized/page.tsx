import { AuthGuard } from "@/features/auth/guard";
import { AuthShell } from "@/features/auth/shell";
import { Welcome } from "@/features/auth/welcome";
export default function Page() {
  return (
    <AuthGuard>
      <AuthShell>
        <Welcome denied />
      </AuthShell>
    </AuthGuard>
  );
}
