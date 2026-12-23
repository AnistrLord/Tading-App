"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, LineChart, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { searchAssets, type MarketAsset } from "@/lib/markets";

export function ChartSymbolPicker({
  value,
  assets,
  onSelect,
  className,
}: {
  value: MarketAsset;
  assets: MarketAsset[];
  onSelect: (asset: MarketAsset) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => (query.trim() ? searchAssets(query) : assets),
    [assets, query]
  );

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-full border border-border bg-card px-3.5 py-2 text-left transition hover:border-[var(--gold-bright)]/50",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <LineChart size={15} className="shrink-0 text-[var(--gold)]" />
          <span className="truncate text-[15px] font-bold tracking-tight">{value.pair}</span>
          <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[9px] font-black tracking-[0.12em] text-muted-foreground uppercase">
            {value.kind}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Change
          <ChevronDown size={14} />
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Change chart market"
          className="fixed inset-0 z-50 flex flex-col bg-background"
        >
          <div className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a market for the chart..."
                className="h-12 rounded-full border-[var(--gold-bright)]/40 bg-muted/40 pl-10 text-base"
                aria-label="Search markets"
              />
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted-foreground">
                No markets match “{query.trim()}”.
              </p>
            ) : (
              <ul className="px-2 py-1">
                {results.map((asset) => (
                  <li key={asset.symbol}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(asset);
                        close();
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left",
                        asset.symbol === value.symbol
                          ? "bg-[var(--gold)]/10 text-foreground"
                          : "text-foreground/90 hover:bg-muted/50"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold tracking-tight">
                          {asset.symbol}
                        </span>
                        <span className="block text-xs text-muted-foreground">{asset.pair}</span>
                      </span>
                      <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[9px] font-black tracking-[0.12em] text-muted-foreground uppercase">
                        {asset.kind}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}
