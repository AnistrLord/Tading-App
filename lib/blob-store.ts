import { Binary, ObjectId, type Collection } from "mongodb";

import { getDb } from "@/lib/db";

export const USER_FILE_FIELDS = [
  "aadhaarFront",
  "aadhaarBack",
  "panCard",
  "selfie",
] as const;

export type UserFileField = (typeof USER_FILE_FIELDS)[number];

export const USER_IMAGE_FIELD_MAP: Record<
  UserFileField,
  { image: "aadhaarFrontImage" | "aadhaarBackImage" | "panCardImage" | "selfieImage"; mime: keyof UserImageMime }
> = {
  aadhaarFront: { image: "aadhaarFrontImage", mime: "aadhaarFrontMimeType" },
  aadhaarBack: { image: "aadhaarBackImage", mime: "aadhaarBackMimeType" },
  panCard: { image: "panCardImage", mime: "panCardMimeType" },
  selfie: { image: "selfieImage", mime: "selfieMimeType" },
};

type UserImageMime = {
  aadhaarFrontMimeType?: string;
  aadhaarBackMimeType?: string;
  panCardMimeType?: string;
  selfieMimeType?: string;
};

export const USER_IMAGE_UNSET = {
  aadhaarFrontImage: "",
  aadhaarBackImage: "",
  panCardImage: "",
  selfieImage: "",
} as const;

export interface UserFileDoc {
  userId: ObjectId;
  field: UserFileField;
  mimeType: string;
  data: Binary | Buffer;
}

export interface PaymentFileDoc {
  paymentId: ObjectId;
  mimeType: string;
  data: Binary | Buffer;
}

function toBuffer(data: Binary | Buffer | Uint8Array | undefined): Buffer | null {
  if (!data) return null;
  if (Buffer.isBuffer(data)) return data.length ? data : null;
  if (data instanceof Uint8Array) return data.length ? Buffer.from(data) : null;
  const buf = Buffer.from(data.buffer);
  return buf.length ? buf : null;
}

async function userFiles(): Promise<Collection<UserFileDoc>> {
  const db = await getDb();
  return db.collection<UserFileDoc>("user_files");
}

async function paymentFiles(): Promise<Collection<PaymentFileDoc>> {
  const db = await getDb();
  return db.collection<PaymentFileDoc>("payment_files");
}

export async function saveUserFile(
  userId: ObjectId,
  field: UserFileField,
  data: Buffer,
  mimeType: string
): Promise<void> {
  const files = await userFiles();
  await files.updateOne(
    { userId, field },
    { $set: { userId, field, mimeType, data } },
    { upsert: true }
  );
}

export async function saveUserFiles(
  userId: ObjectId,
  docs: Partial<Record<UserFileField, { buffer: Buffer; mimeType: string }>>
): Promise<void> {
  const entries = USER_FILE_FIELDS.filter((field) => docs[field]);
  if (!entries.length) return;
  await Promise.all(
    entries.map((field) => {
      const doc = docs[field]!;
      return saveUserFile(userId, field, doc.buffer, doc.mimeType);
    })
  );
}

export async function getUserFile(
  userId: ObjectId,
  field: UserFileField
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const files = await userFiles();
  const doc = await files.findOne({ userId, field });
  const buffer = toBuffer(doc?.data);
  if (!doc || !buffer) return null;
  return { buffer, mimeType: doc.mimeType || "image/jpeg" };
}

export async function userFileFlags(
  userId: ObjectId
): Promise<Record<UserFileField, boolean>> {
  const meta = await userFileMeta(userId);
  return {
    aadhaarFront: Boolean(meta.aadhaarFront),
    aadhaarBack: Boolean(meta.aadhaarBack),
    panCard: Boolean(meta.panCard),
    selfie: Boolean(meta.selfie),
  };
}

export async function userFileMeta(
  userId: ObjectId
): Promise<Record<UserFileField, string | null>> {
  const files = await userFiles();
  const docs = await files
    .find({ userId })
    .project({ field: 1, mimeType: 1, _id: 0 })
    .toArray();
  const result: Record<UserFileField, string | null> = {
    aadhaarFront: null,
    aadhaarBack: null,
    panCard: null,
    selfie: null,
  };
  for (const doc of docs) {
    result[doc.field as UserFileField] = doc.mimeType || "image/jpeg";
  }
  return result;
}

export async function userFilesMetaByUserIds(
  userIds: ObjectId[]
): Promise<Map<string, Record<UserFileField, string | null>>> {
  const empty = (): Record<UserFileField, string | null> => ({
    aadhaarFront: null,
    aadhaarBack: null,
    panCard: null,
    selfie: null,
  });
  const map = new Map<string, Record<UserFileField, string | null>>();
  if (!userIds.length) return map;
  const files = await userFiles();
  const docs = await files
    .find({ userId: { $in: userIds } })
    .project({ userId: 1, field: 1, mimeType: 1, _id: 0 })
    .toArray();
  for (const id of userIds) map.set(String(id), empty());
  for (const doc of docs) {
    const key = String(doc.userId);
    const row = map.get(key) ?? empty();
    row[doc.field as UserFileField] = doc.mimeType || "image/jpeg";
    map.set(key, row);
  }
  return map;
}

export async function savePaymentFile(
  paymentId: ObjectId,
  data: Buffer,
  mimeType: string
): Promise<void> {
  const files = await paymentFiles();
  await files.updateOne(
    { paymentId },
    { $set: { paymentId, mimeType, data } },
    { upsert: true }
  );
}

export async function getPaymentFile(
  paymentId: ObjectId
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const files = await paymentFiles();
  const doc = await files.findOne({ paymentId });
  const buffer = toBuffer(doc?.data);
  if (!doc || !buffer) return null;
  return { buffer, mimeType: doc.mimeType || "image/jpeg" };
}

const globalForBlobs = globalThis as unknown as {
  blobMigration?: Promise<void>;
};

/** Copies embedded KYC/screenshot binaries into sidecar collections, then unsets them. */
export async function migrateEmbeddedBlobs(): Promise<void> {
  if (!globalForBlobs.blobMigration) {
    globalForBlobs.blobMigration = runBlobMigration().catch((err) => {
      globalForBlobs.blobMigration = undefined;
      console.error("Embedded blob migration failed:", err);
    });
  }
  return globalForBlobs.blobMigration;
}

async function runBlobMigration(): Promise<void> {
  const db = await getDb();
  const users = db.collection("users");
  const userCursor = users.find(
    {
      $or: [
        { aadhaarFrontImage: { $exists: true } },
        { aadhaarBackImage: { $exists: true } },
        { panCardImage: { $exists: true } },
        { selfieImage: { $exists: true } },
      ],
    },
    {
      projection: {
        aadhaarFrontImage: 1,
        aadhaarFrontMimeType: 1,
        aadhaarBackImage: 1,
        aadhaarBackMimeType: 1,
        panCardImage: 1,
        panCardMimeType: 1,
        selfieImage: 1,
        selfieMimeType: 1,
      },
      batchSize: 2,
    }
  );

  for await (const doc of userCursor) {
    const id = doc._id as ObjectId;
    const payload: Partial<Record<UserFileField, { buffer: Buffer; mimeType: string }>> = {};
    for (const field of USER_FILE_FIELDS) {
      const mapping = USER_IMAGE_FIELD_MAP[field];
      const buffer = toBuffer(doc[mapping.image] as Buffer | Binary | undefined);
      if (!buffer) continue;
      payload[field] = {
        buffer,
        mimeType: (doc[mapping.mime] as string) || "image/jpeg",
      };
    }
    if (Object.keys(payload).length) {
      await saveUserFiles(id, payload);
    }
    await users.updateOne({ _id: id }, { $unset: USER_IMAGE_UNSET });
  }

  const { connectToDatabase } = await import("@/lib/mongoose");
  const { PaymentRequest } = await import("@/lib/models");
  await connectToDatabase();

  const payCursor = PaymentRequest.find({ screenshotImage: { $exists: true } })
    .select("screenshotImage screenshotMimeType")
    .cursor();

  for await (const doc of payCursor) {
    const id = doc._id as ObjectId;
    const buffer = toBuffer(doc.screenshotImage as Buffer | Binary | undefined);
    if (buffer) {
      await savePaymentFile(id, buffer, doc.screenshotMimeType || "image/jpeg");
    }
    await PaymentRequest.updateOne(
      { _id: id },
      {
        $unset: { screenshotImage: "" },
        $set: {
          hasScreenshot: Boolean(buffer),
          screenshotMimeType: doc.screenshotMimeType || undefined,
        },
      }
    );
  }
}

export async function deletePaymentFile(paymentId: ObjectId): Promise<void> {
  const files = await paymentFiles();
  await files.deleteMany({ paymentId });
}
