import { AuthGuard } from "@/features/auth/guard";
import { ApplicationShell } from "@/components/layout/application-shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard role="EMPLOYEE">
      <ApplicationShell>{children}</ApplicationShell>
    </AuthGuard>
  );
}
