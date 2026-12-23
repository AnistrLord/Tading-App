"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";
import { formatUsd, formatUsdFromInr, usdToInr } from "@/lib/fund";
import {
  formatLiveChange,
  formatLivePrice,
  getAssetBySymbol,
  liveDisplayQuote,
} from "@/lib/markets";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function TradeAssetPage() {
  const params = useParams<{ symbol: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const asset = getAssetBySymbol(params.symbol ?? "");
  const quotes = useLiveQuotes(Boolean(user && asset));

  const [balance, setBalance] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [limitPrice, setLimitPrice] = useState("");
  const [loading, setLoading] = useState<"buy" | "sell" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const walletRes = await fetch("/api/wallet");
        if (!walletRes.ok || cancelled) return;
        const data = await walletRes.json();
        if (!cancelled) setBalance(data.balance);
      } catch {
        if (!cancelled) setError("Could not load wallet.");
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const quote = asset ? quotes[asset.symbol] : undefined;
  const live = asset
    ? liveDisplayQuote(asset.symbol, quote)
    : { price: 0, change: 0, percent: 0 };

  const stats = useMemo(() => {
    const price = live.price;
    const change = live.change;
    const prevClose = price - change;
    return {
      open: prevClose,
      high: Math.max(price, prevClose),
      low: Math.min(price, prevClose),
      prevClose,
      lot: 1,
    };
  }, [live.change, live.price]);

  const isLimit = orderType === "limit";
  const qty = Number(quantity);
  const hasQty = Number.isFinite(qty) && qty > 0;
  const limit = Number(limitPrice);
  const hasLimit = Number.isFinite(limit) && limit > 0;
  // A limit order is sized and funded at the client's own price, not the feed's.
  const workingPrice = isLimit && hasLimit ? limit : live.price;
  const totalQuote = hasQty ? qty * workingPrice : 0;
  const margin = totalQuote;
  // Where the limit sits against the market decides which way it waits.
  const waitsForRise = isLimit && hasLimit && live.price > 0 && limit > live.price;
  const down = live.change < 0 || live.percent < 0;
  const liveColor = down
    ? "text-rose-600 dark:text-rose-400"
    : "text-emerald-600 dark:text-emerald-400";

  const submit = async (direction: "buy" | "sell") => {
    if (!asset) return;
    setError(null);

    if (!hasQty) {
      setError("Enter a quantity greater than zero.");
      return;
    }
    if (!live.price || live.price <= 0) {
      setError("Live price is not available yet.");
      return;
    }
    if (isLimit && !hasLimit) {
      setError("Enter the price you want this order to execute at.");
      return;
    }
    if (balance === null) {
      setError("Wallet balance is still loading. Try again in a moment.");
      return;
    }

    const amountUsd = qty * workingPrice;
    const amountInr = usdToInr(amountUsd);
    const fee = TRADE_CHARGE_INR;
    if (balance < amountInr + fee) {
      setError(
        `Not enough margin. Available ${formatUsdFromInr(balance)}. This ${direction} needs ${formatUsdFromInr(amountInr)} plus ${formatUsdFromInr(fee)} trade charge.`
      );
      return;
    }

    setLoading(direction);
    try {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: asset.symbol,
          direction,
          orderType,
          quantity: qty,
          amount: amountUsd,
          ...(isLimit ? { limitPrice: limit } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (typeof data.error === "string" && /insufficient/i.test(data.error)) {
          setError(
            `Not enough margin. Available ${formatUsdFromInr(data.balance ?? balance)}.`
          );
        } else {
          setError(data.error || `${direction === "buy" ? "Buy" : "Sell"} order failed.`);
        }
        return;
      }

      setBalance(data.balance);
      setQuantity("");
      setLimitPrice("");
      // A market order becomes a position; a limit order waits in the book, so
      // send the client to whichever screen actually shows what they just did.
      router.push(isLimit ? "/app/orders?tab=pending" : "/app/trading");
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex items-center justify-center p-12">
        <p className="text-sm text-muted-foreground">Loading your data...</p>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <p className="text-sm" role="alert">
          That market is not available.
        </p>
        <button
          type="button"
          onClick={() => router.push("/app/dashboard")}
          className="self-start text-sm font-semibold text-[var(--gold-soft)]"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  const fieldClass =
    "h-12 w-full rounded-xl border border-border bg-card px-3.5 text-[15px] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,.04)] outline-none transition placeholder:text-muted-foreground focus:border-[var(--gold-bright)] focus:ring-4 focus:ring-[var(--gold)]/12";

  return (
    <div className="-mx-4 -mt-4 flex min-h-full flex-col bg-background md:-mx-6 md:-mt-6">
      <header className="flex items-center gap-3 px-4 py-3 md:px-5">
        <button
          type="button"
          onClick={() => router.push("/app/dashboard")}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground"
          aria-label="Back to markets"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[22px] font-bold tracking-tight">{asset.pair}</h1>
            <span className="shrink-0 rounded-full border border-[var(--gold-bright)]/35 bg-[var(--gold)]/10 px-2 py-0.5 text-[10px] font-black tracking-[0.14em] text-[var(--gold)] uppercase">
              {asset.kind}
            </span>
          </div>
        </div>
      </header>

      <section className="px-4 md:px-5">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_12px_40px_rgba(0,0,0,.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,.35)]">
          <div className="relative px-5 pt-5 pb-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(80%_80%_at_50%_0%,rgba(211,168,47,.16),transparent_70%)]"
            />
            <p className="text-[11px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
              Live price
            </p>
            <p className={cn("mt-1 font-serif text-[40px] leading-none tracking-tight tabular-nums", liveColor)}>
              {formatLivePrice(asset.symbol, live.price)}
            </p>
            <p className={cn("mt-2 text-sm font-semibold tabular-nums", liveColor)}>
              {formatLiveChange(asset.symbol, live.change, live.price)}{" "}
              ({live.percent >= 0 ? "+" : ""}
              {live.percent.toFixed(2)}%)
            </p>
          </div>

          <div className="grid grid-cols-3 border-t border-border">
            <MiniStat label="Open" value={formatLivePrice(asset.symbol, stats.open)} />
            <MiniStat label="High" value={formatLivePrice(asset.symbol, stats.high)} />
            <MiniStat label="Low" value={formatLivePrice(asset.symbol, stats.low)} last />
            <MiniStat label="Prev close" value={formatLivePrice(asset.symbol, stats.prevClose)} />
            <MiniStat label="Lot" value={String(stats.lot)} />
            <MiniStat label="Quote" value={asset.quote} last />
          </div>
        </div>
      </section>

      <form
        className="mt-4 flex flex-1 flex-col gap-3 px-4 pb-5 md:px-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="quantity" className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Quantity
            </Label>
            <input
              id="quantity"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value);
                setError(null);
              }}
              placeholder="0.00"
              className={fieldClass}
            />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Order type
            </Label>
            <Select
              value={orderType}
              onValueChange={(value) => {
                setOrderType(value === "limit" ? "limit" : "market");
                setError(null);
              }}
            >
              <SelectTrigger className={cn(fieldClass, "justify-between")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="market">Market</SelectItem>
                <SelectItem value="limit">Limit</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLimit ? (
          <div className="grid gap-1.5">
            <Label htmlFor="limit-price" className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Limit price
            </Label>
            <input
              id="limit-price"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={limitPrice}
              onChange={(e) => {
                setLimitPrice(e.target.value);
                setError(null);
              }}
              placeholder={live.price > 0 ? formatLivePrice(asset.symbol, live.price) : "0.00"}
              className={fieldClass}
            />
            <p className="text-xs text-muted-foreground">
              {hasLimit && live.price > 0
                ? `Waits in your orders and fills automatically when ${asset.pair} ${waitsForRise ? "rises to" : "falls to"} ${formatLivePrice(asset.symbol, limit)}. Live ${formatLivePrice(asset.symbol, live.price)}.`
                : `Set the price you want to trade at. Live ${formatLivePrice(asset.symbol, live.price)}.`}
            </p>
          </div>
        ) : (
          <div className="grid gap-1.5">
            <Label htmlFor="market-price" className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Price (market)
            </Label>
            <div
              id="market-price"
              className="flex h-12 items-center justify-between rounded-xl border border-dashed border-border bg-muted/40 px-3.5"
            >
              <span className="text-sm text-muted-foreground">Filled at live</span>
              <span className="font-semibold tabular-nums">{formatLivePrice(asset.symbol, live.price)}</span>
            </div>
          </div>
        )}

        <div className="mt-1 flex items-end justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Order total
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {hasQty ? formatUsd(totalQuote) : formatUsd(0)}{" "}
              <span className="text-sm font-semibold text-muted-foreground">USD</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Margin {formatUsdFromInr(usdToInr(margin))} + {formatUsdFromInr(TRADE_CHARGE_INR)} charge
              {isLimit ? " · held until it fills" : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Wallet
            </p>
            <p className="mt-1 text-sm font-bold tabular-nums">
              {balance == null ? "…" : formatUsdFromInr(balance)}
            </p>
          </div>
        </div>

        {error && (
          <p
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="mt-auto grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => void submit("buy")}
            className="h-[58px] rounded-2xl bg-[linear-gradient(165deg,#6ee7a0_0%,#22c55e_38%,#15803d_100%)] text-[15px] font-black tracking-[0.18em] text-white uppercase shadow-[inset_0_1px_0_rgba(255,255,255,.4),0_12px_24px_rgba(21,128,61,.28)] transition-[transform,filter] hover:brightness-110 active:translate-y-px disabled:opacity-55"
          >
            {loading === "buy" ? "Placing…" : isLimit ? "BUY LIMIT" : "BUY"}
          </button>
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => void submit("sell")}
            className="h-[58px] rounded-2xl bg-[linear-gradient(165deg,#fda4af_0%,#f43f5e_40%,#9f1239_100%)] text-[15px] font-black tracking-[0.18em] text-white uppercase shadow-[inset_0_1px_0_rgba(255,255,255,.32),0_12px_24px_rgba(159,18,57,.28)] transition-[transform,filter] hover:brightness-110 active:translate-y-px disabled:opacity-55"
          >
            {loading === "sell" ? "Placing…" : isLimit ? "SELL LIMIT" : "SELL"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MiniStat({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <div className={cn("px-3 py-3", !last && "border-r border-border")}>
      <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1 text-[13px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}
