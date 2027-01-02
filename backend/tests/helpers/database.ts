import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { env } from "../../src/config/env";
import { ensureIndexes, disconnectDatabase } from "../../src/config/database";
let memory: MongoMemoryServer | undefined;
const name = "workpulse_test";
export function startTestDatabase() {
  return start(env.MONGODB_TEST_URI);
}
export function startTemporaryDatabase() {
  return start(undefined);
}
async function start(uri: string | undefined) {
  if (
    process.env.NODE_ENV !== "test" ||
    (uri &&
      (uri === env.MONGODB_URI ||
        !/^mongodb(?:\+srv)?:\/\/[^/?#]+\/workpulse_test(?:\?[^#]*)?$/.test(
          uri,
        )))
  )
    throw new Error("Use only a dedicated workpulse_test database");
  if (!uri)
    memory = await MongoMemoryServer.create({ binary: { version: "7.0.14" } });
  try {
    await mongoose.connect(uri || memory!.getUri(), {
      dbName: name,
      autoCreate: false,
      autoIndex: false,
      serverSelectionTimeoutMS: 8000,
    });
    if (mongoose.connection.name !== name) throw new Error();
    await ensureIndexes();
  } catch {
    throw new Error("Cannot initialize isolated workpulse_test database");
  }
}
export async function stopTestDatabase() {
  try {
    await disconnectDatabase();
  } finally {
    await memory?.stop();
  }
}
