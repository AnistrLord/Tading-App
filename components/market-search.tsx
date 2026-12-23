"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarketQuoteRow } from "@/components/market-quote-row";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { useChartSymbol, useMarketKind } from "@/hooks/use-market-kind";
import { CRYPTO_ASSETS, FOREX_ASSETS, searchAssets } from "@/lib/markets";

export function MarketSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const quotes = useLiveQuotes(open);
  const [, setMarketKind] = useMarketKind();
  const [, setChartSymbol] = useChartSymbol();

  const results = useMemo(
    () => (query.trim() ? searchAssets(query) : [...FOREX_ASSETS, ...CRYPTO_ASSETS]),
    [query]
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

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Search markets"
        onClick={() => setOpen(true)}
        className="size-8 rounded-full text-[var(--gold)] hover:bg-[var(--gold)]/10"
      >
        <Search className="size-4" />
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search BTC, EUR, forex..."
                className="h-12 rounded-full border-[var(--gold-bright)]/40 bg-muted/40 pl-10 text-base"
                aria-label="Search markets"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Close search"
              onClick={() => {
                setOpen(false);
                setQuery("");
              }}
              className="size-12 rounded-full"
            >
              <X className="size-5" />
            </Button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {results.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted-foreground">
                No markets match “{query.trim()}”.
              </p>
            ) : (
              <ul className="px-2">
                {results.map((asset) => (
                  <li key={asset.symbol} className="border-b border-border/70 last:border-b-0">
                    <MarketQuoteRow
                      asset={asset}
                      quote={quotes[asset.symbol]}
                      selected={false}
                      onSelect={() => {
                        setOpen(false);
                        setQuery("");
                        setMarketKind(asset.kind);
                        setChartSymbol(asset.symbol);
                        router.push(`/app/trade/${asset.symbol}`);
                      }}
                    />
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
