import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/mongoose";
import { Order, type TriggerSide } from "@/lib/models";
import { getLivePrices } from "@/lib/price-service";

/** Don't sweep the book more often than this, however many callers ask. */
const SWEEP_THROTTLE_MS = 750;

let lastSweepAt = 0;
let inflight: Promise<number> | null = null;

/**
 * A resting limit is placed relative to where the market is right now: set below
 * the market it waits for a fall, set above it waits for a rise. Either way it
 * fills the moment the feed reaches the price the client asked for.
 */
export function triggerSideFor(limitPrice: number, referencePrice: number): TriggerSide {
  return limitPrice <= referencePrice ? "at_or_below" : "at_or_above";
}

export function isTriggered(
  triggerSide: TriggerSide | undefined,
  limitPrice: number,
  price: number
) {
  if (!(price > 0) || !(limitPrice > 0)) return false;
  return triggerSide === "at_or_above" ? price >= limitPrice : price <= limitPrice;
}

export function triggerLabel(triggerSide: TriggerSide | undefined) {
  return triggerSide === "at_or_above" ? "Fills at or above" : "Fills at or below";
}

type RestingOrder = {
  _id: mongoose.Types.ObjectId;
  symbol: string;
  limitPrice?: number;
  triggerSide?: TriggerSide;
};

/**
 * Fill every resting limit order the live feed has reached.
 *
 * Margin and the open charge were already taken from the wallet when the order
 * was placed, and amount/units were sized off limitPrice, so a fill is a pure
 * status flip - no money moves here. The `status: "pending"` guard in the update
 * makes it safe to run from several callers at once: only one can win a given
 * order, so an order can never fill twice or fill after it has been cancelled.
 */
export async function processPendingOrders(force = false): Promise<number> {
  if (inflight) return inflight;
  if (!force && Date.now() - lastSweepAt < SWEEP_THROTTLE_MS) return 0;

  const run = sweep().finally(() => {
    lastSweepAt = Date.now();
    inflight = null;
  });
  inflight = run;
  return run;
}

async function sweep(): Promise<number> {
  await connectToDatabase();

  const resting = (await Order.find({ status: "pending" })
    .select("_id symbol limitPrice triggerSide")
    .lean()
    .exec()) as unknown as RestingOrder[];

  if (resting.length === 0) return 0;

  const prices = await getLivePrices([...new Set(resting.map((order) => order.symbol))]);

  let filled = 0;
  for (const order of resting) {
    const key = order.symbol.toUpperCase().replace(/[^A-Z]/g, "");
    const limitPrice = Number(order.limitPrice);
    if (!isTriggered(order.triggerSide, limitPrice, prices[key])) continue;

    const result = await Order.updateOne(
      { _id: order._id, status: "pending" },
      { $set: { status: "open", entryPrice: limitPrice, filledAt: new Date() } }
    );
    if (result.modifiedCount > 0) filled += 1;
  }

  return filled;
}

/** Fire the sweep without making the caller wait on it or care if it fails. */
export function kickPendingOrders() {
  void processPendingOrders().catch((err) => {
    console.warn("Limit order sweep failed:", err);
  });
}
