import { type Collection, type Db } from "mongodb";

import type { UserDoc } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";

const globalForDb = globalThis as unknown as {
  dbReady?: Promise<Db>;
  blobMigrationStarted?: boolean;
};

export async function getDb(): Promise<Db> {
  if (!globalForDb.dbReady) {
    globalForDb.dbReady = (async () => {
      const mongooseInstance = await connectToDatabase();
      const db = mongooseInstance.connection.db;
      if (!db) {
        throw new Error("MongoDB is not connected");
      }
      await Promise.all([
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db.collection("user_files").createIndex({ userId: 1, field: 1 }, { unique: true }),
        db.collection("payment_files").createIndex({ paymentId: 1 }, { unique: true }),
      ]);
      return db;
    })().catch((err) => {
      globalForDb.dbReady = undefined;
      throw err;
    });
  }

  const db = await globalForDb.dbReady;
  if (!globalForDb.blobMigrationStarted) {
    globalForDb.blobMigrationStarted = true;
    void import("@/lib/blob-store").then((mod) => mod.migrateEmbeddedBlobs());
  }
  return db;
}

export async function getUsersCollection(): Promise<Collection<UserDoc>> {
  const db = await getDb();
  return db.collection<UserDoc>("users");
}
