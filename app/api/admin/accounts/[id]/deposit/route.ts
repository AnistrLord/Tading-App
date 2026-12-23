import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";
import { creditWallet } from "@/lib/wallet";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid account id" }, { status: 400 });
  }

  let body: { amount?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const amount = Number(body.amount);
  if (!amount || isNaN(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Amount must be a positive number" },
      { status: 400 }
    );
  }

  const wallet = await creditWallet(id, amount);

  await connectToDatabase();
  await PaymentRequest.create({
    userId: new mongoose.Types.ObjectId(id),
    type: "deposit",
    amount,
    status: "approved",
    payoutMethod: "bank",
    payoutDetails: "ADMIN CREDIT",
    source: "admin",
    fundsLocked: false,
    reviewedBy: new mongoose.Types.ObjectId(auth._id),
    reviewedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ balance: wallet.balance });
}
