import { api } from "@/lib/api";
import { z } from "zod";
const health = z.object({
  success: z.literal(true),
  message: z.literal("WorkPulse API is running"),
  timestamp: z.iso.datetime(),
});
export async function checkHealth(
  signal: AbortSignal,
): Promise<z.infer<typeof health>> {
  const response = await api.get<unknown>("/health", { signal });
  return health.parse(response.data);
}
