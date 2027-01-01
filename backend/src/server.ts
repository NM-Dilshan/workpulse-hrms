import { createServer } from "node:http";
import { app } from "./app";
import { env } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/database";

const server = createServer(app);
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  if (server.listening) {
    const timer = setTimeout(() => server.closeAllConnections(), 10000);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    clearTimeout(timer);
  }
  try {
    await disconnectDatabase();
    console.log("[WorkPulse] Database closed");
  } catch {
    process.exitCode = 1;
    console.error("[WorkPulse] Shutdown failed");
  }
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
server.on("error", () => {
  console.error("[WorkPulse] Cannot start HTTP listener. Check PORT.");
  process.exitCode = 1;
  void shutdown();
});
async function start() {
  console.log("[WorkPulse] Environment loaded");
  try {
    await connectDatabase();
  } catch (error) {
    console.error(
      "[WorkPulse]",
      error instanceof Error ? error.message : "Database unavailable",
    );
    process.exitCode = 1;
    return;
  }
  if (stopping) return disconnectDatabase();
  server.listen(env.PORT, () =>
    console.log("[WorkPulse] API running on port", env.PORT),
  );
}
void start();
