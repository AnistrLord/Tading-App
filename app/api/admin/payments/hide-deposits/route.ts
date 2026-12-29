import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  let body: { ids?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !Array.isArray(body.ids) ||
    body.ids.length === 0 ||
    !body.ids.every(
      (id): id is string =>
        typeof id === "string" && mongoose.Types.ObjectId.isValid(id)
    )
  ) {
    return NextResponse.json(
      { error: "ids must be a non-empty array of valid payment ids" },
      { status: 400 }
    );
  }

  const ids = [...new Set(body.ids)].map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  await connectToDatabase();
  const result = await PaymentRequest.updateMany(
    { _id: { $in: ids }, type: "deposit" },
    { $set: { adminhide: true, updatedAt: new Date() } }
  ).exec();

  return NextResponse.json({
    hiddenCount: result.modifiedCount,
  });
}
