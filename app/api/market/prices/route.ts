import { NextResponse } from "next/server";
import { ALL_ASSETS } from "@/lib/markets";
import { kickPendingOrders } from "@/lib/limit-orders";
import { getLiveQuotes } from "@/lib/price-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const quotes = await getLiveQuotes(ALL_ASSETS.map((asset) => asset.symbol));

    // Every open client polls this once a second, so it is the densest clock the
    // app has. The sweep throttles itself and never blocks the price response.
    kickPendingOrders();

    const prices = Object.fromEntries(
      Object.entries(quotes).map(([symbol, quote]) => [symbol, quote.price])
    );

    return NextResponse.json(
      { prices, quotes },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch price feeds" }, { status: 500 });
  }
}
