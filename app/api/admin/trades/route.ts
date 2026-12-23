import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Order } from "@/lib/models";
import { getLivePrices } from "@/lib/price-service";
import { processPendingOrders } from "@/lib/limit-orders";
import { placeOrder } from "@/lib/place-order";
import { usdToInr } from "@/lib/fund";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();
  // Fill anything the feed has reached so the desk sees a current book.
  await processPendingOrders().catch(() => 0);

  const trades = await Order.find({})
    .sort({ createdAt: -1 })
    .populate("userId", "fullName email")
    .lean()
    .exec();

  const openSymbols = [...new Set(trades.filter((t) => t.status === "open").map((t) => t.symbol))];
  const livePrices = openSymbols.length > 0 ? await getLivePrices(openSymbols) : {};

  const tradesWithPnl = trades.map((t) => {
    // A resting limit has no position yet, so there is nothing to mark.
    if (t.status === "pending" || t.status === "cancelled") {
      return { ...t, currentPnl: 0 };
    }
    if (t.status !== "open") {
      return { ...t, currentPnl: t.pnl ?? 0 };
    }
    const key = t.symbol.toUpperCase().replace(/[^A-Z]/g, "");
    const livePrice = livePrices[key];
    if (!livePrice || livePrice <= 0) {
      return { ...t, currentPnl: t.pnlAdjustment ?? 0 };
    }
    const liveUsd =
      t.direction === "buy"
        ? (livePrice - t.entryPrice) * t.units
        : (t.entryPrice - livePrice) * t.units;
    return { ...t, currentPnl: usdToInr(liveUsd) + (t.pnlAdjustment ?? 0) };
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const totalTrades = trades.length;
  const tradesToday = trades.filter((t) => new Date(t.createdAt) >= todayStart).length;
  const activeUsers = new Set(trades.map((t) => String(t.userId?._id ?? t.userId))).size;
  const pendingOrders = trades.filter((t) => t.status === "pending").length;

  return NextResponse.json({
    trades: tradesWithPnl,
    stats: {
      totalTrades,
      tradesToday,
      activeUsers,
      pendingOrders,
    },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  let body: {
    userId?: string;
    symbol?: string;
    direction?: string;
    orderType?: string;
    amount?: number;
    quantity?: number;
    limitPrice?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { userId, symbol, direction, orderType, amount, quantity, limitPrice } = body;

  if (!userId || !ObjectId.isValid(userId)) {
    return NextResponse.json({ error: "A valid userId is required" }, { status: 400 });
  }

  await connectToDatabase();

  const result = await placeOrder({
    userId,
    symbol,
    direction,
    orderType,
    amount,
    quantity,
    limitPrice,
    placedBy: "admin",
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, balance: result.balance },
      { status: result.status }
    );
  }

  return NextResponse.json({ trade: result.trade, balance: result.balance });
}
