import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { Wallet } from "@/lib/models";
import { getOrCreateWallet } from "@/lib/wallet";
import { settleUnchargedTradeFees } from "@/lib/settle-trade-fees";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  await getOrCreateWallet(auth._id!);
  await settleUnchargedTradeFees(auth._id!);
  const wallet = await Wallet.findOne({
    userId: new mongoose.Types.ObjectId(auth._id!),
  }).lean();

  const balanceUsd =
    typeof wallet?.usdOverride === "number" && wallet.usdOverrideFor === wallet.balance
      ? wallet.usdOverride
      : undefined;

  return NextResponse.json({
    balance: wallet?.balance ?? 0,
    balanceUsd,
    currency: wallet?.currency || "INR",
  });
}
