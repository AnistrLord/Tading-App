import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
import { getLivePrice } from "@/lib/price-service";
import { formatInr, usdToInr } from "@/lib/fund";

interface TradeEditBody {
  symbol?: string;
  direction?: "buy" | "sell";
  amount?: number;
  entryPrice?: number;
  units?: number;
  closePrice?: number | null;
  pnl?: number;
  status?: "pending" | "open" | "closed" | "cancelled";
  limitPrice?: number | null;
  openFee?: number;
  closeFee?: number;
  createdAt?: string;
  closedAt?: string | null;
}

const NUMBER_FIELDS = [
  "amount",
  "entryPrice",
  "units",
  "closePrice",
  "limitPrice",
  "openFee",
  "closeFee",
] as const;

const STATUSES = ["pending", "open", "closed", "cancelled"] as const;

/** A resting limit and an open position both hold margin; a cancelled order was refunded when
 *  it was cancelled and a closed one settled on exit. */
function holdsMargin(status: string) {
  return status === "pending" || status === "open";
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid trade id" }, { status: 400 });
  }

  let body: TradeEditBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  await connectToDatabase();
  const trade = await Order.findById(id);
  if (!trade) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  const previousAmount = Number(trade.amount || 0);
  const previousStatus = trade.status;

  if (body.symbol !== undefined) {
    if (!body.symbol.trim()) {
      return NextResponse.json({ error: "Symbol cannot be empty" }, { status: 400 });
    }
    trade.symbol = body.symbol.trim().toUpperCase();
  }

  if (body.direction !== undefined) {
    if (body.direction !== "buy" && body.direction !== "sell") {
      return NextResponse.json({ error: "Direction must be 'buy' or 'sell'" }, { status: 400 });
    }
    trade.direction = body.direction;
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: `Status must be one of ${STATUSES.join(", ")}` },
        { status: 400 }
      );
    }
    // Margin is held from the moment an order is placed, so moving a ticket
    // between pending and open moves no money. Releasing the hold is what
    // /api/admin/trades/[id]/cancel is for - it refunds as it cancels.
    trade.status = body.status;
  }

  // Every other number field may be nulled out, but amount is the margin the wallet is
  // holding: unsetting it would leave the close payout, the delete refund and the cancel
  // refund with nothing to pay back.
  if (body.amount !== undefined) {
    const nextAmount = Number(body.amount);
    if (body.amount === null || !Number.isFinite(nextAmount) || nextAmount < 0) {
      return NextResponse.json(
        { error: "amount must be a margin of zero or more" },
        { status: 400 }
      );
    }
  }

  for (const field of NUMBER_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;
    if (value === null) {
      trade.set(field, undefined);
      continue;
    }
    const num = Number(value);
    if (isNaN(num)) {
      return NextResponse.json({ error: `${field} must be a number` }, { status: 400 });
    }
    trade.set(field, num);
  }

  if (body.pnl !== undefined) {
    const targetPnl = Number(body.pnl);
    if (isNaN(targetPnl)) {
      return NextResponse.json({ error: "pnl must be a number" }, { status: 400 });
    }
    if (trade.status === "closed") {
      trade.pnl = targetPnl;
    } else if (trade.status === "pending" || trade.status === "cancelled") {
      // Nothing is marked to market until the order fills.
      trade.pnl = 0;
      trade.pnlAdjustment = 0;
    } else {
      const livePrice = await getLivePrice(trade.symbol);
      const liveUsd =
        trade.direction === "buy"
          ? (livePrice - trade.entryPrice) * trade.units
          : (trade.entryPrice - livePrice) * trade.units;
      trade.pnlAdjustment = targetPnl - usdToInr(liveUsd);
    }
  }

  if (body.createdAt !== undefined) {
    const date = new Date(body.createdAt);
    if (isNaN(date.getTime())) {
      return NextResponse.json({ error: "createdAt must be a valid date" }, { status: 400 });
    }
    trade.createdAt = date;
  }

  if (body.closedAt !== undefined) {
    if (body.closedAt === null) {
      trade.closedAt = undefined;
    } else {
      const date = new Date(body.closedAt);
      if (isNaN(date.getTime())) {
        return NextResponse.json({ error: "closedAt must be a valid date" }, { status: 400 });
      }
      trade.closedAt = date;
    }
  }

  // Resizing the held margin has to move the same money in or out of the client wallet, or
  // the hold and the refund drift apart: amount is what the close payout, the delete refund
  // and cancelPendingOrder all pay back.
  const amountDelta = Number(trade.amount || 0) - previousAmount;
  const marginIsHeld = holdsMargin(previousStatus) && holdsMargin(trade.status);
  if (marginIsHeld && amountDelta !== 0) {
    const wallet = await getOrCreateWallet(trade.userId);
    if (amountDelta > 0 && wallet.balance < amountDelta) {
      return NextResponse.json(
        {
          error: `Client has ${formatInr(wallet.balance)} available; holding ${formatInr(amountDelta)} more margin needs that much free balance.`,
        },
        { status: 400 }
      );
    }
    wallet.balance = Math.max(0, wallet.balance - amountDelta);
    wallet.updatedAt = new Date();
    await wallet.save();
  }

  await trade.save();

  return NextResponse.json({ trade });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid trade id" }, { status: 400 });
  }

  await connectToDatabase();
  const trade = await Order.findById(id);
  if (!trade) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  // Open positions and resting limits both still hold margin; a cancelled order
  // was refunded when it was cancelled, and a closed one settled on exit.
  if (trade.status === "open" || trade.status === "pending") {
    const wallet = await getOrCreateWallet(trade.userId);
    const refund = Number(trade.amount || 0) + Number(trade.openFee || 0);
    wallet.balance += refund;
    wallet.updatedAt = new Date();
    await wallet.save();
  }

  await trade.deleteOne();

  return NextResponse.json({ ok: true });
}
