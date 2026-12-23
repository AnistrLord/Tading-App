import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/mongoose";
import { Order, type IOrder, type OrderType } from "@/lib/models";
import { getLivePrice } from "@/lib/price-service";
import { creditWallet, debitWalletIfSufficient, getOrCreateWallet } from "@/lib/wallet";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";
import { triggerSideFor } from "@/lib/limit-orders";
import { formatUsdFromInr, usdToInr } from "@/lib/fund";

export interface PlaceOrderInput {
  userId: string | mongoose.Types.ObjectId;
  symbol?: string;
  direction?: string;
  orderType?: string;
  /** Notional in USD. Used when no explicit quantity is given. */
  amount?: number | string;
  /** Units of the base asset. Preferred sizing input for limit orders. */
  quantity?: number | string;
  limitPrice?: number | string;
  placedBy: "user" | "admin";
}

export type PlaceOrderResult =
  | { ok: true; trade: IOrder; balance: number }
  | { ok: false; status: number; error: string; balance?: number };

function num(value: number | string | undefined) {
  if (value === undefined || value === null || value === "") return NaN;
  return Number(value);
}

/**
 * Size, fund and record one order for a client.
 *
 * Market orders open straight away at the live price. Limit orders are sized off
 * the client's own limitPrice and parked as `pending`; the margin and the open
 * charge are taken now and held, so when the feed reaches the level the sweep in
 * lib/limit-orders only has to flip the status. Cancelling hands the hold back.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const { placedBy } = input;
  const symbol = String(input.symbol ?? "").trim();
  const direction = input.direction;
  const orderType: OrderType = input.orderType === "limit" ? "limit" : "market";

  if (!symbol) {
    return { ok: false, status: 400, error: "Symbol is required" };
  }
  if (direction !== "buy" && direction !== "sell") {
    return { ok: false, status: 400, error: "Direction must be 'buy' or 'sell'" };
  }

  await connectToDatabase();

  const marketPrice = await getLivePrice(symbol);
  if (!marketPrice || marketPrice <= 0) {
    return { ok: false, status: 500, error: "Unable to retrieve price feed for this asset" };
  }

  const limitPrice = num(input.limitPrice);
  if (orderType === "limit" && !(limitPrice > 0)) {
    return { ok: false, status: 400, error: "Enter a limit price greater than zero" };
  }

  // A limit order is priced at the client's level; a market order at the feed.
  const fillPrice = orderType === "limit" ? limitPrice : marketPrice;

  const quantity = num(input.quantity);
  const amountUsdInput = num(input.amount);
  let units: number;
  if (quantity > 0) {
    units = quantity;
  } else if (amountUsdInput > 0) {
    units = amountUsdInput / fillPrice;
  } else {
    return {
      ok: false,
      status: 400,
      error: "Enter a quantity, or an amount, greater than zero",
    };
  }
  if (!Number.isFinite(units) || units <= 0) {
    return { ok: false, status: 400, error: "Quantity must be greater than zero" };
  }

  const tradeCost = usdToInr(units * fillPrice);
  const openFee = TRADE_CHARGE_INR;
  const required = tradeCost + openFee;

  const wallet = await debitWalletIfSufficient(input.userId, required);
  if (!wallet) {
    const current = await getOrCreateWallet(input.userId);
    const who = placedBy === "admin" ? "Client has insufficient" : "Insufficient";
    return {
      ok: false,
      status: 400,
      error: `${who} available margin. Need ${formatUsdFromInr(required)} including ${formatUsdFromInr(openFee)} trade charge.`,
      balance: current.balance,
    };
  }

  try {
    const trade = await Order.create({
      userId:
        typeof input.userId === "string"
          ? new mongoose.Types.ObjectId(input.userId)
          : input.userId,
      symbol: symbol.toUpperCase(),
      direction,
      amount: tradeCost,
      entryPrice: fillPrice,
      units,
      orderType,
      limitPrice: orderType === "limit" ? limitPrice : undefined,
      triggerSide:
        orderType === "limit" ? triggerSideFor(limitPrice, marketPrice) : undefined,
      status: orderType === "limit" ? "pending" : "open",
      placedBy,
      openFee,
      closeFee: 0,
      createdAt: new Date(),
      filledAt: orderType === "limit" ? undefined : new Date(),
    });

    return { ok: true, trade, balance: wallet.balance };
  } catch (err) {
    // The hold is only justified by a saved order, so hand it straight back.
    await creditWallet(input.userId, required);
    console.error("Failed to record order:", err);
    return { ok: false, status: 500, error: "Could not record the order. Try again." };
  }
}
