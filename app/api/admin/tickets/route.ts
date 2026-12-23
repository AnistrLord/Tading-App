import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { SupportTicket } from "@/lib/models";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  const tickets = await SupportTicket.find({})
    .sort({ createdAt: -1 })
    .populate("userId", "fullName email mobile")
    .lean()
    .exec();

  return NextResponse.json({ tickets });
}
