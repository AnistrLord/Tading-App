import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";
import { readPaymentScreenshot } from "@/lib/payments";
import { savePaymentFile } from "@/lib/blob-store";

const METHODS = new Set(["upi", "scanner", "bank"]);

export async function POST(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  const contentType = request.headers.get("content-type") || "";

  let amount = 0;
  let utr: string | undefined;
  let method = "upi";
  let screenshotImage: Buffer | undefined;
  let screenshotMimeType: string | undefined;

  if (contentType.includes("application/json")) {
    let body: { amount?: number; utr?: string; method?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    amount = Number(body.amount);
    if (typeof body.utr === "string" && body.utr.trim()) utr = body.utr.trim();
    if (typeof body.method === "string" && METHODS.has(body.method)) method = body.method;
  } else {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    amount = Number(formData.get("amount"));
    const utrRaw = formData.get("utr");
    const methodRaw = formData.get("method");
    if (typeof utrRaw === "string" && utrRaw.trim()) utr = utrRaw.trim();
    if (typeof methodRaw === "string" && METHODS.has(methodRaw)) method = methodRaw;

    const screenshot = formData.get("screenshot");
    if (screenshot instanceof File && screenshot.size > 0) {
      try {
        const saved = await readPaymentScreenshot(screenshot);
        screenshotImage = saved.buffer;
        screenshotMimeType = saved.mimeType;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to save screenshot";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Enter a valid deposit amount" }, { status: 400 });
  }

  if (!screenshotImage) {
    return NextResponse.json({ error: "Upload a payment screenshot to submit a deposit" }, { status: 400 });
  }

  await connectToDatabase();
  const payment = await PaymentRequest.create({
    userId: new mongoose.Types.ObjectId(auth._id),
    type: "deposit",
    amount,
    status: "pending",
    screenshotMimeType,
    hasScreenshot: true,
    utr,
    payoutMethod: method === "bank" ? "bank" : "upi",
    payoutDetails: method.toUpperCase(),
    source: "client",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await savePaymentFile(new ObjectId(String(payment._id)), screenshotImage, screenshotMimeType!);

  return NextResponse.json({
    payment: {
      _id: String(payment._id),
      type: payment.type,
      amount: payment.amount,
      status: payment.status,
    },
  }, { status: 201 });
}
