import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
import { getLivePrice } from "@/lib/price-service";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";
import { usdToInr } from "@/lib/fund";
import mongoose from "mongoose";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;
  if (auth.bulktrade === true) {
    return NextResponse.json(
      { error: "Bulk Trade", code: "BULK_TRADE_ENABLED" },
      { status: 403 }
    );
  }

  const { id } = await params;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  await connectToDatabase();

  const trade = await Order.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(auth._id),
  });

  if (!trade) {
    return NextResponse.json({ error: "Position not found" }, { status: 404 });
  }

  if (trade.status !== "open") {
    return NextResponse.json({ error: "Position is already closed" }, { status: 400 });
  }

  const closePrice = await getLivePrice(trade.symbol);
  if (!closePrice || closePrice <= 0) {
    return NextResponse.json({ error: "Unable to retrieve current price feed" }, { status: 500 });
  }

  let pnlUsd = 0;
  if (trade.direction === "buy") {
    pnlUsd = (closePrice - trade.entryPrice) * trade.units;
  } else {
    pnlUsd = (trade.entryPrice - closePrice) * trade.units;
  }
  const pnl = usdToInr(pnlUsd) + (trade.pnlAdjustment ?? 0);

  const closeFee = TRADE_CHARGE_INR;
  trade.status = "closed";
  trade.closePrice = closePrice;
  trade.pnl = pnl;
  trade.closeFee = closeFee;
  trade.closedAt = new Date();
  await trade.save();

  const wallet = await getOrCreateWallet(auth._id!);
  const payout = trade.amount + pnl - closeFee;

  wallet.balance = Math.max(0, wallet.balance + payout);
  wallet.updatedAt = new Date();
  await wallet.save();

  return NextResponse.json({
    trade,
    balance: wallet.balance,
  });
}

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  return NextResponse.json({ bulkTrade: auth.bulktrade === true });
}
