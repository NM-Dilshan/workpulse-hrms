import mongoose from "mongoose";
import { env } from "./env";
import * as models from "../models";

const db = mongoose.connection;
let opening: Promise<void> | undefined;
let closing = false;
db.on("disconnected", () => {
  if (!closing) console.warn("[WorkPulse] Database disconnected");
});
db.on("reconnected", () => console.log("[WorkPulse] Database reconnected"));
db.on("error", () => console.error("[WorkPulse] Database connection error"));

export function getDatabaseStatus() {
  return db.readyState === 1 ? "connected" : "disconnected";
}
export async function checkDatabaseReadiness() {
  if (getDatabaseStatus() !== "connected" || !db.db) return false;
  try {
    return (await db.db.command({ ping: 1 }, { timeoutMS: 2500 })).ok === 1;
  } catch {
    return false;
  }
}
export async function ensureIndexes() {
  for (const model of Object.values(models)) {
    await model.createIndexes();
    const { toCreate } = await model.diffIndexes();
    if (toCreate.length) throw new Error("Missing required index");
    console.log(
      "[WorkPulse] Verified",
      model.collection.name,
      model.schema.indexes().length,
      "indexes",
    );
  }
}
async function open() {
  const uri = env.MONGODB_URI;
  if (
    env.NODE_ENV === "test" ||
    !uri ||
    !/^mongodb(\+srv)?:\/\/[^\s]+$/.test(uri)
  )
    throw new Error(
      "Set a valid MONGODB_URI in backend/.env outside test mode",
    );
  closing = false;
  try {
    await mongoose.connect(uri, {
      dbName: "workpulse_db",
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 8000,
    });
    if (db.name !== "workpulse_db" || !(await checkDatabaseReadiness()))
      throw new Error();
  } catch {
    throw new Error(
      "Database unavailable. Check URI encoding, credentials, DNS and Atlas network access.",
    );
  }
  console.log("[WorkPulse] MongoDB connected successfully");
  console.log("[WorkPulse] Database: workpulse_db");
  try {
    await ensureIndexes();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000)
      throw new Error(
        "Duplicate data prevents a unique index. Review existing records.",
      );
    throw new Error(
      "Index verification failed. Check permissions and existing index definitions.",
    );
  }
}
export function connectDatabase() {
  if (opening) return opening;
  if (getDatabaseStatus() === "connected") return Promise.resolve();
  opening = open()
    .catch(async (error) => {
      await disconnectDatabase();
      throw error;
    })
    .finally(() => {
      opening = undefined;
    });
  return opening;
}
export async function disconnectDatabase() {
  closing = true;
  await mongoose.disconnect();
}
