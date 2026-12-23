import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { SupportTicket } from "@/lib/models";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ticket id" }, { status: 400 });
  }

  let body: { body?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.body?.trim() ?? "";
  if (!text) {
    return NextResponse.json({ error: "Reply cannot be empty" }, { status: 400 });
  }

  await connectToDatabase();
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  if (ticket.status === "closed") {
    return NextResponse.json({ error: "Ticket is already closed" }, { status: 400 });
  }

  ticket.replies.push({ author: "admin", body: text, createdAt: new Date() });
  await ticket.save();

  const populated = await SupportTicket.findById(id).populate("userId", "fullName email mobile");
  return NextResponse.json({ ticket: populated });
}
