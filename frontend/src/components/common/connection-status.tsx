"use client";
import { useEffect, useState } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { checkHealth } from "@/services/health";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "./loading-spinner";
const labels = {
  pending: "Connecting to server",
  online: "System connected",
  offline: "Server unavailable",
};
export function StatusBadge({ state }: { state: keyof typeof labels }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-3 text-sm font-medium text-primary"
    >
      {state === "pending" ? (
        <LoadingSpinner />
      ) : state === "online" ? (
        <span className="mx-1 size-2 rounded-full bg-success ring-4 ring-success/10" />
      ) : (
        <TriangleAlert aria-hidden className="size-4 text-warning-ink" />
      )}
      {labels[state]}
    </span>
  );
}
export function ConnectionStatus() {
  const [state, setState] = useState<keyof typeof labels>("pending");
  useEffect(() => {
    if (state !== "pending") return;
    const controller = new AbortController();
    checkHealth(controller.signal).then(
      () => {
        if (!controller.signal.aborted) setState("online");
      },
      () => {
        if (!controller.signal.aborted) setState("offline");
      },
    );
    return () => controller.abort();
  }, [state]);
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-3">
      <StatusBadge state={state} />
      {state === "offline" && (
        <Button variant="outline" onClick={() => setState("pending")}>
          <RefreshCw />
          Retry
        </Button>
      )}
    </div>
  );
}
