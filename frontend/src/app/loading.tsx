import { LoadingSpinner } from "@/components/common/loading-spinner";
export default function Loading() {
  return (
    <main role="status" className="grid min-h-svh place-items-center">
      <LoadingSpinner />
      <span className="sr-only">Loading WorkPulse</span>
    </main>
  );
}
