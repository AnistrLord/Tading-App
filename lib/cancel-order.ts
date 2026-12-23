import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/mongoose";
import { Order, type IOrder } from "@/lib/models";
import { creditWallet } from "@/lib/wallet";

export type CancelOrderResult =
  | { ok: true; trade: IOrder; balance: number }
  | { ok: false; status: number; error: string };

/**
 * Release a resting limit order and return the margin plus the open charge that
 * were held when it was placed.
 *
 * The `status: "pending"` guard is what keeps the refund honest: if the sweep in
 * lib/limit-orders filled this order a moment ago, the update matches nothing and
 * we report the fill instead of paying the hold back on a live position. Note the
 * cancelled order keeps its openFee - zeroing it would make
 * settleUnchargedTradeFees read it as an unpaid leg and debit the client again.
 */
export async function cancelPendingOrder(
  orderId: string,
  options: { userId?: string | mongoose.Types.ObjectId } = {}
): Promise<CancelOrderResult> {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return { ok: false, status: 400, error: "Invalid order ID" };
  }

  await connectToDatabase();

  const scope: Record<string, unknown> = { _id: new mongoose.Types.ObjectId(orderId) };
  if (options.userId) {
    scope.userId =
      typeof options.userId === "string"
        ? new mongoose.Types.ObjectId(options.userId)
        : options.userId;
  }

  const trade = await Order.findOneAndUpdate(
    { ...scope, status: "pending" },
    { $set: { status: "cancelled", cancelledAt: new Date() } },
    { new: true }
  );

  if (!trade) {
    const existing = await Order.findOne(scope).lean();
    if (!existing) return { ok: false, status: 404, error: "Order not found" };
    if (existing.status === "open") {
      return {
        ok: false,
        status: 409,
        error: "This order already filled and is now an open position.",
      };
    }
    return { ok: false, status: 400, error: `Order is already ${existing.status}` };
  }

  const held = Number(trade.amount || 0) + Number(trade.openFee || 0);
  const wallet = await creditWallet(trade.userId, held);

  return { ok: true, trade, balance: wallet.balance };
}
