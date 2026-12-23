import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin, sanitizeUser, USER_SAFE_PROJECTION, type UserDoc } from "@/lib/auth";
import { userFilesMetaByUserIds } from "@/lib/blob-store";
import { getUsersCollection } from "@/lib/db";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const status = request.nextUrl.searchParams.get("status");
  const users = await getUsersCollection();

  const filter: Record<string, unknown> = { role: { $ne: "admin" } };
  if (status) {
    const statuses = status.split(",").map((s) => s.trim()).filter(Boolean);
    if (statuses.length > 1) {
      filter.status = { $in: statuses };
    } else if (statuses.length === 1) {
      filter.status = statuses[0];
    }
  }

  const docs = await users
    .find(filter)
    .project<UserDoc>(USER_SAFE_PROJECTION)
    .sort({ createdAt: -1 })
    .toArray();

  const ids = docs
    .map((doc) => doc._id)
    .filter((id): id is ObjectId => Boolean(id));
  const fileMeta = await userFilesMetaByUserIds(ids);

  return NextResponse.json({
    users: docs.map((doc) => {
      const meta = fileMeta.get(String(doc._id));
      return {
        ...sanitizeUser(doc as UserDoc),
        documents: {
          aadhaarFront: meta?.aadhaarFront || doc.aadhaarFrontMimeType || null,
          aadhaarBack: meta?.aadhaarBack || doc.aadhaarBackMimeType || null,
          panCard: meta?.panCard || doc.panCardMimeType || null,
          selfie: meta?.selfie || doc.selfieMimeType || null,
        },
      };
    }),
  });
}

