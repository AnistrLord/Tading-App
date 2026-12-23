import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { getCompanyProfile, hasQr } from "@/lib/company-profile";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  const profile = await getCompanyProfile();

  return NextResponse.json({
    upiId: profile.upiId || process.env.UPI_ID || "up789@ptaxis",
    upiName: profile.accountHolderName || process.env.UPI_NAME || "Trade India",
    qrUrl: hasQr(profile)
      ? `/api/wallet/deposit-qr?t=${profile.updatedAt?.getTime() ?? Date.now()}`
      : process.env.UPI_QR_URL || "/upi-qr.svg",
    bank: {
      accountName: profile.accountHolderName || process.env.BANK_ACCOUNT_NAME || "Tade India",
      accountNumber: profile.accountNumber || process.env.BANK_ACCOUNT_NUMBER || "20393984439",
      ifsc: profile.ifsc || process.env.BANK_IFSC || "SBIN0004388",
      bankName: profile.bankName || process.env.BANK_NAME || "State Bank of India",
    },
  });
}
