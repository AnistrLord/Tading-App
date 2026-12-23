import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { deletePaymentFile, getPaymentFile } from "@/lib/blob-store";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
  }

  const paymentId = new mongoose.Types.ObjectId(id);
  const stored = await getPaymentFile(paymentId);
  if (stored) {
    return new NextResponse(new Uint8Array(stored.buffer), {
      headers: {
        "Content-Type": stored.mimeType || "image/jpeg",
        "Cache-Control": "private, max-age=60",
        "Content-Disposition": "inline; filename=\"screenshot\"",
      },
    });
  }

  await connectToDatabase();
  const payment = await PaymentRequest.findById(id).select("screenshotImage screenshotMimeType");
  if (!payment?.screenshotImage || !payment.screenshotImage.length) {
    return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(payment.screenshotImage), {
    headers: {
      "Content-Type": payment.screenshotMimeType || "image/jpeg",
      "Cache-Control": "private, max-age=60",
      "Content-Disposition": "inline; filename=\"screenshot\"",
    },
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
  }

  await connectToDatabase();
  const updated = await PaymentRequest.updateOne(
    { _id: id },
    { $unset: { screenshotImage: "", screenshotMimeType: "" }, $set: { hasScreenshot: false } }
  );
  if (!updated.matchedCount) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  await deletePaymentFile(new mongoose.Types.ObjectId(id));
  return NextResponse.json({ ok: true });
}
