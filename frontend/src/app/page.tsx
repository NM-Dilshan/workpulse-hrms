import { AuthGuard } from "@/features/auth/guard";
export default function Home() {
  return <AuthGuard />;
}
