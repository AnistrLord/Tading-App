import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";
import { creditWallet, debitWalletIfSufficient } from "@/lib/wallet";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
  }

  let body: { status?: string; adminNote?: string; adminhide?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.adminhide !== undefined) {
    if (
      body.adminhide !== true ||
      body.status !== undefined ||
      body.adminNote !== undefined
    ) {
      return NextResponse.json(
        { error: "adminhide can only be set to true on its own" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const payment = await PaymentRequest.findOneAndUpdate(
      { _id: id, type: "deposit" },
      { $set: { adminhide: true, updatedAt: new Date() } },
      { new: true }
    )
      .select("_id adminhide")
      .exec();

    if (!payment) {
      return NextResponse.json(
        { error: "Deposit request not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      payment: { _id: String(payment._id), adminhide: payment.adminhide },
    });
  }

  if (body.status !== "approved" && body.status !== "rejected") {
    return NextResponse.json(
      { error: "status must be approved or rejected" },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const payment = await PaymentRequest.findById(id).select("-screenshotImage");
  if (!payment) {
    return NextResponse.json({ error: "Payment request not found" }, { status: 404 });
  }

  if (payment.status !== "pending") {
    return NextResponse.json(
      { error: "Only pending requests can be reviewed" },
      { status: 400 }
    );
  }

  if (body.status === "approved") {
    if (payment.type === "deposit") {
      await creditWallet(payment.userId, payment.amount);
    } else if (!payment.fundsLocked) {
      const wallet = await debitWalletIfSufficient(payment.userId, payment.amount);
      if (!wallet) {
        return NextResponse.json(
          { error: "User has insufficient balance to approve this withdrawal" },
          { status: 400 }
        );
      }
    }
  } else if (payment.type === "withdrawal" && payment.fundsLocked) {
    await creditWallet(payment.userId, payment.amount);
  }

  payment.status = body.status;
  payment.adminNote = body.adminNote?.trim() || undefined;
  payment.reviewedBy = new mongoose.Types.ObjectId(auth._id);
  payment.reviewedAt = new Date();
  payment.updatedAt = new Date();
  await payment.save();

  const obj = payment.toObject();
  delete obj.screenshotImage;
  return NextResponse.json({ payment: obj });
}
