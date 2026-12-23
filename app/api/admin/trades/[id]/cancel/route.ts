import { NextRequest, NextResponse } from "next/server";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { cancelPendingOrder } from "@/lib/cancel-order";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  const result = await cancelPendingOrder(id);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ trade: result.trade, balance: result.balance });
}
