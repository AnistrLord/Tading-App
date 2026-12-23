import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireActiveUser } from "@/lib/auth";
import { cancelPendingOrder } from "@/lib/cancel-order";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const result = await cancelPendingOrder(id, { userId: auth._id! });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ trade: result.trade, balance: result.balance });
}
