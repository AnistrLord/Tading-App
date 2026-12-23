/** How often the server itself checks resting limit orders against the feed. */
const LIMIT_ORDER_TICK_MS = 2000;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { connectToDatabase } = await import("./lib/mongoose");
  const { getDb } = await import("./lib/db");
  await connectToDatabase();
  await getDb();

  // Limit orders have to fill on their own, whether or not anyone has the app
  // open, so the server keeps its own clock on the book. Requests kick the same
  // sweep, and it throttles internally, so the two can't double up.
  const { processPendingOrders } = await import("./lib/limit-orders");
  const globalScope = globalThis as typeof globalThis & {
    __limitOrderTicker?: NodeJS.Timeout;
  };
  clearInterval(globalScope.__limitOrderTicker);
  const ticker = setInterval(() => {
    processPendingOrders().catch((err) => {
      console.warn("Limit order tick failed:", err);
    });
  }, LIMIT_ORDER_TICK_MS);
  ticker.unref?.();
  globalScope.__limitOrderTicker = ticker;
}
