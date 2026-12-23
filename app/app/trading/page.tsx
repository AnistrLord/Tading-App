"use client";

import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { MarketKindSwitch } from "@/components/market-kind-switch";
import { LiveOrderCard, type BookOrder } from "@/components/live-order-card";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { useMarketKind } from "@/hooks/use-market-kind";
import { useMarketSwipe } from "@/hooks/use-market-swipe";
import { CRYPTO_ASSETS, liveDisplayQuote } from "@/lib/markets";
import { formatUsdFromInr, usdToInr } from "@/lib/fund";
import { cn } from "@/lib/utils";

const cryptoSymbols = new Set(CRYPTO_ASSETS.map((asset) => asset.symbol));

export default function TradingPage() {
  const { user, loading: authLoading } = useAuth();
  const quotes = useLiveQuotes(true);
  const [marketType, setMarketType] = useMarketKind();
  const swipe = useMarketSwipe(marketType, setMarketType);
  const [orders, setOrders] = useState<BookOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/trades", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        setOrders((data.trades || []).filter((order: BookOrder) => order.status === "open"));
      } catch {
        /* keep last */
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const id = window.setInterval(load, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [user]);

  const visible = useMemo(
    () =>
      orders.filter((order) =>
        marketType === "crypto"
          ? cryptoSymbols.has(order.symbol)
          : !cryptoSymbols.has(order.symbol)
      ),
    [orders, marketType]
  );

  const stats = useMemo(() => {
    let invested = 0;
    let current = 0;
    let pnl = 0;
    for (const order of visible) {
      const mark = liveDisplayQuote(order.symbol, quotes[order.symbol]).price;
      const livePnlUsd =
        (order.direction === "buy" ? mark - order.entryPrice : order.entryPrice - mark) *
        order.units;
      const livePnl = usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
      invested += order.amount;
      current += order.amount + livePnl;
      pnl += livePnl;
    }
    return {
      invested,
      current,
      pnl,
      ret: invested > 0 ? (pnl / invested) * 100 : 0,
    };
  }, [visible, quotes]);

  if (authLoading || !user) {
    return (
      <div className="flex items-center justify-center p-12">
        <p className="text-sm text-muted-foreground">Loading your data...</p>
      </div>
    );
  }

  return (
    <div
      className="-mx-4 -mt-4 flex min-h-full flex-col bg-background md:-mx-6 md:-mt-6"
      ref={swipe}
    >
      <div className="border-b border-border px-4 py-2 md:px-5">
        <MarketKindSwitch value={marketType} onChange={setMarketType} />
      </div>

      <div className="flex-1 space-y-4 px-4 py-4 md:px-5">
        <div className="grid grid-cols-2 gap-2.5">
          <StatCard label="Invested Capital" value={money(stats.invested)} />
          <StatCard label="Current Value" value={money(stats.current)} />
          <StatCard
            label="Total P/L"
            value={`${stats.pnl >= 0 ? "+" : "-"}${money(stats.pnl)}`}
            tone={stats.pnl >= 0 ? "up" : "down"}
          />
          <StatCard
            label="Overall Return"
            value={`${stats.ret >= 0 ? "▲" : "▼"} ${Math.abs(stats.ret).toFixed(2)}%`}
            tone={stats.ret >= 0 ? "up" : "down"}
          />
        </div>

        <h2 className="pt-1 text-sm font-bold text-muted-foreground">
          Open Positions ({visible.length})
        </h2>

        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading live orders...</p>
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No open {marketType} orders.
          </p>
        ) : (
          <div className="space-y-3">
            {visible.map((order) => (
              <LiveOrderCard
                key={order._id}
                order={order}
                quote={quotes[order.symbol]}
                onClosed={(id) =>
                  setOrders((prev) => prev.filter((item) => item._id !== id))
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function money(value: number) {
  return formatUsdFromInr(Math.abs(value));
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card px-3.5 py-3">
      <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 text-lg font-bold tabular-nums",
          tone === "up" && "text-[#16a34a]",
          tone === "down" && "text-[#e11d48]",
          !tone && "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}
