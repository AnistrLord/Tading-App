import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { ContactMessage } from "@/lib/models";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  const messages = await ContactMessage.find({}).sort({ createdAt: -1 }).lean().exec();

  return NextResponse.json({ messages });
}
