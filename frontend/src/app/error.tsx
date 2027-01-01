"use client";
import { ErrorState } from "@/components/common/states";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <ErrorState retry={reset} />;
}
