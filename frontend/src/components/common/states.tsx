import Link from "next/link";
import { Button } from "@/components/ui/button";
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6 text-center">
      <h1>{title}</h1>
      {children}
    </main>
  );
}
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <EmptyState title="Something went wrong">
      <Button onClick={retry}>Try again</Button>
    </EmptyState>
  );
}
export function MissingPage() {
  return (
    <EmptyState title="Page not found">
      <Button asChild>
        <Link href="/">Back to WorkPulse</Link>
      </Button>
    </EmptyState>
  );
}
