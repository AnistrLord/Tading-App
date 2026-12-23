import { connectToDatabase } from "@/lib/mongoose";
import { Wallet } from "@/lib/models";
import mongoose from "mongoose";

function toUserId(userId: string | mongoose.Types.ObjectId) {
  return typeof userId === "string" ? new mongoose.Types.ObjectId(userId) : userId;
}

export async function getOrCreateWallet(userId: string | mongoose.Types.ObjectId) {
  await connectToDatabase();
  const oid = toUserId(userId);
  let wallet = await Wallet.findOne({ userId: oid });
  if (!wallet) {
    try {
      wallet = await Wallet.create({
        userId: oid,
        balance: 0,
        currency: "INR",
        updatedAt: new Date(),
      });
    } catch (e: unknown) {
      // Handle concurrent creation race condition
      wallet = await Wallet.findOne({ userId: oid });
      if (!wallet) throw e;
    }
  }
  return wallet;
}

export async function creditWallet(userId: string | mongoose.Types.ObjectId, amount: number) {
  const wallet = await getOrCreateWallet(userId);
  wallet.balance += amount;
  wallet.updatedAt = new Date();
  await wallet.save();
  return wallet;
}

export async function debitWalletIfSufficient(
  userId: string | mongoose.Types.ObjectId,
  amount: number
) {
  await getOrCreateWallet(userId);
  const oid = toUserId(userId);
  return Wallet.findOneAndUpdate(
    { userId: oid, balance: { $gte: amount } },
    { $inc: { balance: -amount }, $set: { updatedAt: new Date() } },
    { new: true }
  );
}
