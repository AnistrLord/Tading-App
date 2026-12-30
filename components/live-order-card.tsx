"use client";

import { useEffect, useRef, useState } from "react";
import { Layers3, X } from "lucide-react";

import {
  formatLivePrice,
  getAssetBySymbol,
  liveDisplayQuote,
} from "@/lib/markets";
import { formatUsdFromInr, usdToInr } from "@/lib/fund";
import { cn } from "@/lib/utils";

export type BookOrder = {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  status: "pending" | "open" | "closed" | "cancelled";
  orderType?: "market" | "limit";
  limitPrice?: number;
  triggerSide?: "at_or_above" | "at_or_below";
  createdAt?: string;
  filledAt?: string;
  cancelledAt?: string;
  closedAt?: string;
  lot?: number;
};

/** Card figures are shown without a currency symbol. */
function money(valueInr: number) {
  return formatUsdFromInr(Math.abs(valueInr)).replace("$", "");
}

function pnlText(pnl: number, pct: number) {
  const sign = pnl >= 0 ? "+" : "-";
  return `${sign}${money(pnl)} (${pnl >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;
}

export function LiveOrderCard({
  order,
  quote,
  onClosed,
  onCancelled,
}: {
  order: BookOrder;
  quote?: { price?: number; change?: number; percent?: number };
  onClosed?: (orderId: string) => void;
  onCancelled?: (orderId: string) => void;
}) {
  const [exiting, setExiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [bulkTradeNotice, setBulkTradeNotice] = useState(false);
  const closeNoticeButtonRef = useRef<HTMLButtonElement>(null);

  const asset = getAssetBySymbol(order.symbol);
  const closed = order.status === "closed";
  const pending = order.status === "pending";
  const cancelled = order.status === "cancelled";
  const isBuy = order.direction === "buy";
  const mark = closed
    ? (order.closePrice ?? order.entryPrice)
    : liveDisplayQuote(order.symbol, quote).price;

  const livePnlUsd =
    (isBuy ? mark - order.entryPrice : order.entryPrice - mark) * order.units;
  const pnl =
    closed && typeof order.pnl === "number"
      ? order.pnl
      : usdToInr(livePnlUsd) + (order.pnlAdjustment ?? 0);
  const pnlPct = order.amount > 0 ? (pnl / order.amount) * 100 : 0;
  const profit = pnl >= 0;

  const lot = order.lot ?? Math.max(1, Math.round(order.amount / 10000) || 1);
  const qtyPerLot = order.units / lot;
  const positionSize = order.units;
  const liveTone = profit
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-rose-600 dark:text-rose-400";

  const handleCancel = async () => {
    if (!pending || exiting) return;
    setError(null);
    setExiting(true);
    try {
      const res = await fetch(`/api/trades/${order._id}/cancel`, {
        method: "POST",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to cancel this order.");
        return;
      }
      onCancelled?.(order._id);
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setExiting(false);
    }
  };

  const handleExit = async () => {
    if (closed || exiting) return;
    setError(null);
    setExiting(true);
    try {
      const res = await fetch(`/api/trades/${order._id}/close`, {
        method: "POST",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === "BULK_TRADE_ENABLED") {
          setBulkTradeNotice(true);
          return;
        }
        setError(data.error ?? "Unable to exit position.");
        return;
      }
      onClosed?.(order._id);
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setExiting(false);
    }
  };

  const requestExit = async () => {
    if (closed || exiting) return;
    setError(null);
    setExiting(true);
    try {
      const res = await fetch(`/api/trades/${order._id}/close`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error ?? "Unable to check whether this position can be exited.",
        );
        return;
      }
      if (data.bulkTrade === true) {
        setBulkTradeNotice(true);
        return;
      }
      setConfirming(true);
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setExiting(false);
    }
  };

  useEffect(() => {
    if (!bulkTradeNotice) return;
    const previousFocus = document.activeElement;
    closeNoticeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setBulkTradeNotice(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [bulkTradeNotice]);

  if (pending || cancelled) {
    const level = order.limitPrice ?? order.entryPrice;
    return (
      <>
        <article
          className={cn(
            "overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm border-l-[3px]",
            pending
              ? "border-l-[var(--gold-bright)]"
              : "border-l-muted-foreground/40",
          )}
        >
          <div className="px-4 pt-4 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <h3 className="truncate text-[17px] font-bold tracking-tight">
                  {asset?.pair ?? order.symbol}
                </h3>
                <span
                  className={cn(
                    "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-black tracking-[0.12em] uppercase",
                    isBuy
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
                  )}
                >
                  {isBuy ? "BUY" : "SELL"}
                </span>
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-black tracking-[0.12em] text-muted-foreground uppercase">
                  Limit
                </span>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-muted-foreground">
                  {pending ? "On hold" : "Was"}
                </p>
                <p className="mt-0.5 text-[15px] font-bold tabular-nums">
                  {money(order.amount)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              <div>
                <p className="text-[11px] text-muted-foreground">Limit Price</p>
                <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                  {formatLivePrice(order.symbol, level)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Live Price</p>
                <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                  {formatLivePrice(
                    order.symbol,
                    liveDisplayQuote(order.symbol, quote).price,
                  )}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Quantity</p>
                <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                  {order.units.toLocaleString("en-US", {
                    maximumFractionDigits: order.units >= 1 ? 2 : 6,
                  })}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Order Value</p>
                <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                  {money(order.amount)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 border-t border-border px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Status</p>
              <p
                className={cn(
                  "mt-0.5 text-[13px] font-bold",
                  pending ? "text-[var(--gold-soft)]" : "text-muted-foreground",
                )}
              >
                {pending
                  ? `Waiting — fills automatically ${
                      order.triggerSide === "at_or_above"
                        ? "at or above"
                        : "at or below"
                    } ${formatLivePrice(order.symbol, level)}`
                  : "Cancelled — margin returned"}
              </p>
            </div>

            {pending ? (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={exiting}
                className="shrink-0 rounded-lg border border-border px-4 py-2 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-60"
              >
                {exiting ? "Cancelling…" : "Cancel"}
              </button>
            ) : (
              <span className="shrink-0 rounded-lg bg-muted px-4 py-2 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Cancelled
              </span>
            )}
          </div>

          {error && (
            <p
              className="border-t border-rose-500/20 px-4 py-2 text-xs text-rose-600 dark:text-rose-400"
              role="alert"
            >
              {error}
            </p>
          )}
        </article>

        {confirming && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => !exiting && setConfirming(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-semibold text-foreground">
                Cancel this order?
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {asset?.pair ?? order.symbol} · {isBuy ? "BUY" : "SELL"} limit
                at {formatLivePrice(order.symbol, level)}
              </p>
              <p className="mt-2 text-sm text-foreground">
                It will not execute, and {money(order.amount)} of held margin
                plus the trade charge go back to your wallet.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={exiting}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleCancel();
                    setConfirming(false);
                  }}
                  disabled={exiting}
                  className="rounded-md bg-foreground px-3 py-1.5 text-sm font-bold text-background disabled:opacity-60"
                >
                  {exiting ? "Cancelling…" : "Cancel Order"}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <article
        className={cn(
          "overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm",
          "border-l-[3px]",
          profit ? "border-l-emerald-500" : "border-l-rose-500",
        )}
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-[17px] font-bold tracking-tight">
                {asset?.pair ?? order.symbol}
              </h3>
              <span
                className={cn(
                  "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-black tracking-[0.12em] uppercase",
                  isBuy
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
                )}
              >
                {isBuy ? "BUY" : "SELL"}
              </span>
              {order.orderType === "limit" && (
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-black tracking-[0.12em] text-muted-foreground uppercase">
                  Limit
                </span>
              )}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] text-muted-foreground">Invested</p>
              <p className="mt-0.5 text-[15px] font-bold tabular-nums">
                {money(order.amount)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <div>
              <p className="text-[11px] text-muted-foreground">
                {isBuy ? "Buy Price" : "Sell Price"}
              </p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {formatLivePrice(order.symbol, order.entryPrice)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                {closed ? "Close Price" : "Live Price"}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-[15px] font-semibold tabular-nums",
                  liveTone,
                )}
              >
                {formatLivePrice(order.symbol, mark)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Lot / Qty</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {lot} x{" "}
                {qtyPerLot.toLocaleString("en-US", {
                  maximumFractionDigits: qtyPerLot >= 1 ? 2 : 6,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Position Size</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">
                {positionSize.toLocaleString("en-US", {
                  maximumFractionDigits: positionSize >= 1 ? 2 : 6,
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              {closed ? "Realized P/L" : "Unrealized P/L"}
            </p>
            <p
              className={cn(
                "mt-0.5 text-[15px] font-bold tabular-nums",
                liveTone,
              )}
            >
              {pnlText(pnl, pnlPct)}
            </p>
          </div>

          {closed ? (
            <span className="rounded-lg bg-muted px-4 py-2 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Closed
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void requestExit()}
              disabled={exiting}
              className="rounded-lg bg-foreground px-5 py-2 text-sm font-bold text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {exiting ? "Checking…" : "Exit"}
            </button>
          )}
        </div>

        {error && (
          <p
            className="border-t border-rose-500/20 px-4 py-2 text-xs text-rose-600 dark:text-rose-400"
            role="alert"
          >
            {error}
          </p>
        )}
      </article>

      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => !exiting && setConfirming(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-foreground">
              Exit this position?
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {asset?.pair ?? order.symbol} · {isBuy ? "BUY" : "SELL"} ·{" "}
              {pnlText(pnl, pnlPct)}
            </p>
            <p className="mt-2 text-sm text-foreground">
              This will close the position at the current live price. This
              can&apos;t be undone.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={exiting}
                className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleExit();
                  setConfirming(false);
                }}
                disabled={exiting}
                className="rounded-md bg-foreground px-3 py-1.5 text-sm font-bold text-background disabled:opacity-60"
              >
                {exiting ? "Exiting…" : "Confirm Exit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {bulkTradeNotice && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={() => setBulkTradeNotice(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-trade-title"
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--gold-bright)]/35 bg-card text-card-foreground shadow-2xl shadow-black/30"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-1 w-full bg-[var(--gold-bright)]" />
            <div className="p-5 sm:p-6">
              <button
                ref={closeNoticeButtonRef}
                type="button"
                onClick={() => setBulkTradeNotice(false)}
                aria-label="Close Bulk Trade notice"
                className="absolute right-3 top-4 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-bright)]"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
              <div className="flex items-center gap-3 pr-9">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--gold-bright)]/30 bg-[var(--gold-bright)]/10 text-[var(--gold-bright)]">
                  <Layers3 aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--gold-bright)] uppercase">
                    Trade access
                  </p>
                  <h2
                    id="bulk-trade-title"
                    className="mt-0.5 text-xl font-bold tracking-tight"
                  >
                    Bulk Trade
                  </h2>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-muted-foreground">
                Exiting trades is unavailable at the moment
              </p>
              <button
                type="button"
                onClick={() => setBulkTradeNotice(false)}
                className="mt-6 w-full rounded-xl bg-[var(--gold-bright)] px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-bright)]"
              >
                Got it
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
