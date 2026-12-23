"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SettingsSubpage } from "@/components/settings-subpage";
import type { BookOrder } from "@/components/live-order-card";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { liveDisplayQuote } from "@/lib/markets";
import { formatUsdFromInr, usdToInr } from "@/lib/fund";

export default function OrderHistorySettingsPage() {
  const { user } = useAuth();
  const quotes = useLiveQuotes(true);
  const [orders, setOrders] = useState<BookOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/trades", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { trades: [] }))
      .then((data) => setOrders(data.trades || []))
      .finally(() => setLoading(false));
  }, [user]);

  const pnlFor = (order: BookOrder): number => {
    if (order.status === "closed") return order.pnl ?? 0;
    const mark = liveDisplayQuote(order.symbol, quotes[order.symbol]).price;
    const livePnlUsd =
      (order.direction === "buy" ? mark - order.entryPrice : order.entryPrice - mark) * order.units;
    return usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
  };

  const downloadCsv = () => {
    const header = ["Symbol", "Side", "Amount", "Entry", "Status", "PnL", "Opened"];
    const rows = orders.map((order) => [
      order.symbol,
      order.direction,
      String(order.amount),
      String(order.entryPrice),
      order.status,
      String(pnlFor(order)),
      order.createdAt ? new Date(order.createdAt).toISOString() : "",
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "globlefx-order-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return null;

  const openCount = orders.filter((order) => order.status === "open").length;
  const closedCount = orders.filter((order) => order.status === "closed").length;

  return (
    <SettingsSubpage title="Order History" subtitle="Download Order History">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-xs text-muted-foreground">Open</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{openCount}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-xs text-muted-foreground">Closed</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{closedCount}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={downloadCsv}
        disabled={loading || orders.length === 0}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white disabled:opacity-50"
      >
        <Download size={16} />
        Download CSV
      </button>

      <div className="mt-5 space-y-2">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders to download yet.</p>
        ) : (
          orders.slice(0, 8).map((order) => {
            const pnl = pnlFor(order);
            return (
              <div
                key={order._id}
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold">{order.symbol}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {order.direction} · {order.status}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums">{formatUsdFromInr(order.amount)}</p>
                  <p
                    className={`text-xs font-semibold tabular-nums ${
                      pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {pnl >= 0 ? "+" : "-"}
                    {formatUsdFromInr(Math.abs(pnl))}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </SettingsSubpage>
  );
}
