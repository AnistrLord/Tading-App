import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
import { processPendingOrders } from "@/lib/limit-orders";
import { placeOrder } from "@/lib/place-order";
import { settleUnchargedTradeFees } from "@/lib/settle-trade-fees";
import mongoose from "mongoose";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  await getOrCreateWallet(auth._id!);
  await settleUnchargedTradeFees(auth._id!);
  // Fill anything the feed has reached so the book below is already up to date.
  await processPendingOrders().catch(() => 0);
  const trades = await Order.find({ userId: new mongoose.Types.ObjectId(auth._id) })
    .sort({ createdAt: -1 })
    .exec();

  return NextResponse.json({ trades });
}

export async function POST(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { symbol, direction, amount, quantity, orderType, limitPrice } = body;

  const result = await placeOrder({
    userId: auth._id!,
    symbol,
    direction,
    amount,
    quantity,
    orderType,
    limitPrice,
    placedBy: "user",
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, balance: result.balance },
      { status: result.status }
    );
  }

  return NextResponse.json({ trade: result.trade, balance: result.balance });
}
