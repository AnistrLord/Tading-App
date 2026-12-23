import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";

export async function POST(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  const contentType = request.headers.get("content-type") || "";

  let amount = 0;
  if (contentType.includes("application/json")) {
    let body: { amount?: number };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    amount = Number(body.amount);
  } else {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }
    amount = Number(formData.get("amount"));
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Enter a valid withdrawal amount" }, { status: 400 });
  }

  // Payouts always go to the bank account on the user's profile.
  const bankName = auth.bankName?.trim();
  const accountNumber = auth.accountNumber?.trim();
  const ifsc = auth.ifsc?.trim();
  if (!bankName || !accountNumber || !ifsc) {
    return NextResponse.json(
      { error: "Bank details are missing on your profile. Please contact support." },
      { status: 400 }
    );
  }
  const payoutDetails = [
    auth.fullName,
    bankName,
    `A/C ${accountNumber}`,
    `IFSC ${ifsc.toUpperCase()}`,
  ].filter(Boolean).join(" · ");

  // Funds stay in the wallet until an admin approves; the debit happens at
  // approval time. Count other pending withdrawals so the same balance can't
  // back several requests at once.
  const wallet = await getOrCreateWallet(auth._id!);
  await connectToDatabase();
  const [pending] = await PaymentRequest.aggregate<{ total: number }>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(auth._id),
        type: "withdrawal",
        status: "pending",
        fundsLocked: { $ne: true },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  if (wallet.balance - (pending?.total ?? 0) < amount) {
    return NextResponse.json(
      { error: "Insufficient wallet balance for this withdrawal" },
      { status: 400 }
    );
  }

  const payment = await PaymentRequest.create({
    userId: new mongoose.Types.ObjectId(auth._id),
    type: "withdrawal",
    amount,
    status: "pending",
    hasScreenshot: false,
    payoutMethod: "bank",
    payoutDetails,
    fundsLocked: false,
    source: "client",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({
    payment: {
      _id: String(payment._id),
      type: payment.type,
      amount: payment.amount,
      status: payment.status,
    },
  }, { status: 201 });
}
