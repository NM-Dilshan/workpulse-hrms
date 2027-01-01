import { connectDatabase, disconnectDatabase } from "./config/database";
connectDatabase()
  .then(disconnectDatabase)
  .catch((error) => {
    console.error("[WorkPulse]", error.message);
    process.exitCode = 1;
  });
