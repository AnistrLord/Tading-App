import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  const userId = new mongoose.Types.ObjectId(auth._id);
  const payments = await PaymentRequest.find({
    $or: [{ userId }, { userId: String(auth._id) }],
  })
    .select("-screenshotImage")
    .sort({ createdAt: -1 })
    .lean()
    .exec();

  return NextResponse.json({
    payments: payments.map((item) => ({
      _id: String(item._id),
      type: item.type,
      amount: item.amount,
      status: item.status,
      utr: item.utr,
      payoutMethod: item.payoutMethod,
      payoutDetails: item.payoutDetails,
      adminNote: item.adminNote,
      source: item.source || "client",
      createdAt: item.createdAt,
    })),
  });
}
