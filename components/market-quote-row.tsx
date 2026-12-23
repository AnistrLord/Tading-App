"use client";

import { cn } from "@/lib/utils";
import {
  formatLiveChange,
  formatLivePrice,
  liveDisplayQuote,
  type MarketAsset,
} from "@/lib/markets";
import type { LiveQuote } from "@/lib/price-service";

const FLAG_CODES: Record<string, string> = {
  EUR: "eu",
  USD: "us",
  GBP: "gb",
  JPY: "jp",
  AUD: "au",
  CAD: "ca",
  CHF: "ch",
  NZD: "nz",
};

const CRYPTO_ICONS: Record<string, string> = {
  BTC: "btc",
  ETH: "eth",
  SOL: "sol",
  BNB: "bnb",
  XRP: "xrp",
  ADA: "ada",
};

const METAL_BADGE: Record<string, { label: string; className: string }> = {
  XAU: {
    label: "Au",
    className: "bg-[linear-gradient(145deg,#f5e7a8,#d3a82f)] text-[#5c4308]",
  },
  XAG: {
    label: "Ag",
    className: "bg-[linear-gradient(145deg,#f3f4f6,#9ca3af)] text-[#374151]",
  },
};

function flagSrc(code: string) {
  return `/api/icon/flag/${code}`;
}

function cryptoSrc(code: string) {
  return `/api/icon/crypto/${code}`;
}

function PairIcon({ asset, side }: { asset: MarketAsset; side: "base" | "quote" }) {
  const code = side === "base" ? asset.base : asset.quote;
  const metal = METAL_BADGE[code];
  const position =
    side === "base" ? "relative z-0" : "absolute top-0 left-[18px] z-10";

  if (metal && side === "base") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex size-9 items-center justify-center rounded-full text-[11px] font-black ring-2 ring-white dark:ring-zinc-900",
          metal.className,
          position
        )}
      >
        {metal.label}
      </span>
    );
  }

  const src =
    asset.kind === "crypto" && side === "base"
      ? cryptoSrc(CRYPTO_ICONS[code] ?? code.toLowerCase())
      : flagSrc(FLAG_CODES[code] ?? "us");

  return (
    <img
      src={src}
      alt=""
      className={cn(
        "size-9 rounded-full bg-white object-cover ring-2 ring-white dark:bg-zinc-900 dark:ring-zinc-900",
        position
      )}
    />
  );
}

export function MarketQuoteRow({
  asset,
  quote,
  selected,
  onSelect,
}: {
  asset: MarketAsset;
  quote?: LiveQuote;
  selected: boolean;
  onSelect: () => void;
}) {
  const live = liveDisplayQuote(asset.symbol, quote);
  const up = live.percent > 0 || live.change > 0;
  const down = live.percent < 0 || live.change < 0;
  const tone = down ? "text-[#e56b7a]" : up ? "text-[#2fa37c]" : "text-muted-foreground";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center justify-between gap-3 px-3 py-3 text-left",
        selected && "rounded-2xl bg-[linear-gradient(180deg,#eef4ff,#e8eefc)] dark:bg-[linear-gradient(180deg,rgba(56,189,248,.16),rgba(37,99,235,.12))]"
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="relative h-9 w-[52px] shrink-0">
          <PairIcon asset={asset} side="base" />
          <PairIcon asset={asset} side="quote" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-foreground">
              {asset.symbol}
            </span>
            <span className="size-1 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          </span>
          <span className="text-xs text-muted-foreground">{asset.pair}</span>
        </span>
      </span>

      <span className="text-right">
        <span className="block text-[17px] font-bold tabular-nums text-foreground">
          {formatLivePrice(asset.symbol, live.price)}
        </span>
        {live.price > 0 ? (
          <span className={cn("text-[11px] font-medium tabular-nums", tone)}>
            {formatLiveChange(asset.symbol, live.change, live.price)}{" "}
            {`${live.percent > 0 ? "+" : ""}${live.percent.toFixed(2)}%`}
          </span>
        ) : (
          <span className="text-[11px] font-medium text-muted-foreground">Waiting for feed</span>
        )}
      </span>
    </button>
  );
}
