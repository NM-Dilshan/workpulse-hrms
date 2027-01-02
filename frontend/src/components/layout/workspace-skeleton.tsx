import { Skeleton } from "@/components/ui/skeleton";
export default function WorkspaceSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading workspace…</span>
      <Skeleton className="h-60 rounded-xl" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  );
}
