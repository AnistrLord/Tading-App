import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { getOrCreateWallet } from "@/lib/wallet";

/** Admin-only manual credit. User deposits go through /api/payments/deposit. */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  let body: { amount?: number; userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const depositAmount = Number(body.amount);
  if (isNaN(depositAmount) || depositAmount <= 0) {
    return NextResponse.json({ error: "Invalid deposit amount" }, { status: 400 });
  }

  const targetUserId = body.userId || auth._id!.toString();
  const wallet = await getOrCreateWallet(targetUserId);
  wallet.balance += depositAmount;
  wallet.updatedAt = new Date();
  await wallet.save();

  return NextResponse.json({
    balance: wallet.balance,
    currency: wallet.currency || "INR",
  });
}
