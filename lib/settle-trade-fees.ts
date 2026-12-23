import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongoose";
import { Order, Wallet } from "@/lib/models";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";

const inFlight = new Map<string, Promise<number>>();

/**
 * Persist ₹10 on any historical open/close that never stored a fee, and debit
 * the wallet by the gap so older trades lower available cash the same way new
 * fills do. Safe to call on every wallet/trades read.
 */
export async function settleUnchargedTradeFees(
  userId: string | mongoose.Types.ObjectId
): Promise<number> {
  const key = String(userId);
  const pending = inFlight.get(key);
  if (pending) return pending;

  const run = settleUnchargedTradeFeesOnce(key);
  inFlight.set(key, run);
  try {
    return await run;
  } finally {
    inFlight.delete(key);
  }
}

async function settleUnchargedTradeFeesOnce(userId: string): Promise<number> {
  await connectToDatabase();
  const uid = new mongoose.Types.ObjectId(userId);

  const missingOpen = {
    userId: uid,
    $or: [
      { openFee: { $exists: false } },
      { openFee: null },
      { openFee: { $lte: 0 } },
    ],
  };
  const missingClose = {
    userId: uid,
    status: "closed" as const,
    $or: [
      { closeFee: { $exists: false } },
      { closeFee: null },
      { closeFee: { $lte: 0 } },
    ],
  };

  const [openCount, closeCount] = await Promise.all([
    Order.countDocuments(missingOpen),
    Order.countDocuments(missingClose),
  ]);
  const legs = openCount + closeCount;
  if (legs === 0) return 0;

  const debit = legs * TRADE_CHARGE_INR;

  await Order.updateMany(missingOpen, { $set: { openFee: TRADE_CHARGE_INR } });
  await Order.updateMany(missingClose, { $set: { closeFee: TRADE_CHARGE_INR } });

  await Wallet.updateOne(
    { userId: uid },
    { $inc: { balance: -debit }, $set: { updatedAt: new Date() } }
  );
  await Wallet.updateOne(
    { userId: uid, balance: { $lt: 0 } },
    { $set: { balance: 0, updatedAt: new Date() } }
  );

  return debit;
}
