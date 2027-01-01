import { env } from "./config/env";
import { app } from "./app";
const server = app.listen(env.PORT);
server.once("listening", () =>
  console.log("WorkPulse API listening on port", env.PORT),
);
server.on("error", (error: NodeJS.ErrnoException) => {
  console.error("HTTP server failed", error.code);
  process.exitCode = 1;
});
function shutdown() {
  server.close((error) => {
    if (error) process.exitCode = 1;
  });
  setTimeout(() => server.closeAllConnections(), 10000).unref();
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
