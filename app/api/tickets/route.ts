import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { SupportTicket } from "@/lib/models";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  const tickets = await SupportTicket.find({
    userId: new mongoose.Types.ObjectId(auth._id),
  })
    .sort({ createdAt: -1 })
    .exec();

  return NextResponse.json({ tickets });
}

export async function POST(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  let body: { subject?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const subject = body.subject?.trim() ?? "";
  const message = body.message?.trim() ?? "";
  if (!subject || !message) {
    return NextResponse.json({ error: "Subject and message are required" }, { status: 400 });
  }

  await connectToDatabase();
  const ticket = await SupportTicket.create({
    userId: new mongoose.Types.ObjectId(auth._id),
    subject,
    message,
    status: "open",
    replies: [],
    createdAt: new Date(),
  });

  return NextResponse.json({ ticket });
}
