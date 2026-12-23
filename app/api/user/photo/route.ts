import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAuth } from "@/lib/auth";
import { getUserFile } from "@/lib/blob-store";
import { getUsersCollection } from "@/lib/db";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (isAuthError(auth)) return auth;

  const userId = new ObjectId(auth._id);
  const stored = await getUserFile(userId, "selfie");
  if (stored) {
    return new NextResponse(new Uint8Array(stored.buffer), {
      headers: {
        "Content-Type": stored.mimeType || "image/jpeg",
        "Cache-Control": "private, max-age=60",
      },
    });
  }

  const users = await getUsersCollection();
  const doc = await users.findOne(
    { _id: userId },
    { projection: { selfieImage: 1, selfieMimeType: 1 } }
  );

  if (!doc?.selfieImage || !doc.selfieImage.length) {
    return NextResponse.json({ error: "No photo on file" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(doc.selfieImage), {
    headers: {
      "Content-Type": doc.selfieMimeType || "image/jpeg",
      "Cache-Control": "private, max-age=60",
    },
  });
}
