"use client";

import { useEffect, useState } from "react";

import type { LiveQuote } from "@/lib/price-service";

const POLL_MS = 1000;

export function useLiveQuotes(enabled = true) {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let inFlight = false;

    const pull = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(`/api/market/prices?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        const incoming = (data.quotes ?? {}) as Record<string, LiveQuote>;
        const next: Record<string, LiveQuote> = {};
        for (const [symbol, quote] of Object.entries(incoming)) {
          if (quote?.price && quote.price > 0) next[symbol] = quote;
        }
        if (Object.keys(next).length === 0) return;
        setQuotes((prev) => ({ ...prev, ...next }));
      } catch {
        /* keep last real quotes */
      } finally {
        inFlight = false;
      }
    };

    pull();
    const id = window.setInterval(pull, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [enabled]);

  return quotes;
}
