"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { formatUsdFromInr } from "@/lib/fund";
import { getAssetBySymbol } from "@/lib/markets";
import {
  TRADE_CHARGE_INR,
  chargeSide,
  roundTripFee,
} from "@/lib/trade-fees";

type TradeRow = {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  status: "open" | "closed";
  createdAt?: string;
  closedAt?: string;
  openFee?: number;
  closeFee?: number;
};

type ChargeRow = {
  id: string;
  at: string;
  pair: string;
  side: "buy" | "sell";
  leg: "open" | "close";
  amount: number;
  running: number;
};

function storedCharge(value: number | undefined) {
  if (typeof value === "number" && value > 0) return value;
  return TRADE_CHARGE_INR;
}

export function TradeChargesView() {
  const { user } = useAuth();
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/trades", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) setTrades(data.trades || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const rows = useMemo(() => {
    const chronological: Omit<ChargeRow, "running">[] = [];
    for (const trade of trades) {
      const pair = getAssetBySymbol(trade.symbol)?.pair ?? trade.symbol;
      chronological.push({
        id: `${trade._id}-open`,
        at: trade.createdAt || "",
        pair,
        side: chargeSide(trade.direction, "open"),
        leg: "open",
        amount: storedCharge(trade.openFee),
      });
      if (trade.status === "closed") {
        chronological.push({
          id: `${trade._id}-close`,
          at: trade.closedAt || trade.createdAt || "",
          pair,
          side: chargeSide(trade.direction, "close"),
          leg: "close",
          amount: storedCharge(trade.closeFee),
        });
      }
    }
    chronological.sort((a, b) => +new Date(a.at) - +new Date(b.at));
    let running = 0;
    const withRunning: ChargeRow[] = chronological.map((row) => {
      running += row.amount;
      return { ...row, running };
    });
    return withRunning.reverse();
  }, [trades]);

  const total = rows[0]?.running ?? 0;

  if (!user) return null;

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <p className="border-b border-border px-4 py-2.5 text-[11px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
          Desk tariff
        </p>
        <div className="grid grid-cols-3 divide-x divide-border">
          <TariffCell label="Buy" value={formatUsdFromInr(TRADE_CHARGE_INR)} />
          <TariffCell label="Sell" value={formatUsdFromInr(TRADE_CHARGE_INR)} />
          <TariffCell label="Round trip" value={formatUsdFromInr(roundTripFee())} />
        </div>
        <p className="border-t border-border px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {formatUsdFromInr(TRADE_CHARGE_INR)} leaves your wallet on every buy and every sell. Opening
          then closing a position is {formatUsdFromInr(roundTripFee())}. Older fills are charged the
          same way as new ones.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card px-4 py-4">
        <p className="text-[11px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
          Total deducted
        </p>
        <p className="mt-1 font-serif text-3xl font-semibold tabular-nums tracking-tight">
          {formatUsdFromInr(total)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {rows.length} {rows.length === 1 ? "charge" : "charges"} taken from available
          cash
        </p>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading charges…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          Place a buy or sell and the {formatUsdFromInr(TRADE_CHARGE_INR)} desk charge will show up here.
        </p>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((row, index) => (
            <li
              key={row.id}
              className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                  <span>{row.pair}</span>
                  <span
                    className={
                      row.side === "buy"
                        ? "rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 uppercase dark:text-emerald-400"
                        : "rounded-md bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-rose-700 uppercase dark:text-rose-400"
                    }
                  >
                    {row.side}
                  </span>
                  <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {row.leg}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.at ? new Date(row.at).toLocaleString() : "—"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                  −{formatUsdFromInr(row.amount)}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                  {index === 0 ? "All charges" : "Running"} {formatUsdFromInr(row.running)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TariffCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 py-4 text-center">
      <p className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1 font-serif text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
