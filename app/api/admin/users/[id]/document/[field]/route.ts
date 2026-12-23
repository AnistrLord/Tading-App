import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin } from "@/lib/auth";
import {
  getUserFile,
  saveUserFile,
  USER_IMAGE_FIELD_MAP,
  type UserFileField,
} from "@/lib/blob-store";
import { getUsersCollection } from "@/lib/db";

function fileResponse(bytes: Buffer | Uint8Array, mimeType: string, filename: string) {
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": mimeType || "application/octet-stream",
      "Cache-Control": "private, max-age=60",
      "Content-Disposition": `inline; filename="${filename}"`,
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; field: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id, field } = await params;
  const mapping = USER_IMAGE_FIELD_MAP[field as UserFileField];
  if (!mapping || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid document request" }, { status: 400 });
  }

  const userId = new ObjectId(id);
  const stored = await getUserFile(userId, field as UserFileField);
  if (stored) {
    return fileResponse(
      new Uint8Array(stored.buffer),
      stored.mimeType || "image/jpeg",
      `${field}`
    );
  }

  const users = await getUsersCollection();
  const doc = await users.findOne(
    { _id: userId },
    { projection: { [mapping.image]: 1, [mapping.mime]: 1 } }
  );
  const record = doc as unknown as Record<string, Buffer | string | undefined> | null;
  const bytes = record?.[mapping.image] as Buffer | undefined;
  if (!doc || !bytes || !bytes.length) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return fileResponse(
    new Uint8Array(bytes),
    (record?.[mapping.mime] as string) || "image/jpeg",
    field
  );
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; field: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id, field } = await params;
  const mapping = USER_IMAGE_FIELD_MAP[field as UserFileField];
  if (!mapping || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid document request" }, { status: 400 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "File must be an image" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "File must be under 5MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const userId = new ObjectId(id);
  const users = await getUsersCollection();
  const updated = await users.updateOne(
    { _id: userId },
    { $set: { [mapping.mime]: file.type }, $unset: { [mapping.image]: "" } }
  );

  if (!updated.matchedCount) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await saveUserFile(userId, field as UserFileField, buffer, file.type);
  return NextResponse.json({ ok: true });
}
