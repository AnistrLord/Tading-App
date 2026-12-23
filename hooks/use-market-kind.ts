"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import {
  getChartSymbol,
  getMarketKind,
  getServerChartSymbol,
  getServerMarketKind,
  hydrateMarketKind,
  setChartSymbol,
  setMarketKind,
  subscribeMarketKind,
} from "@/lib/market-kind-store";
import type { MarketKind } from "@/lib/markets";

/**
 * Forex/Crypto tab shared across the app screens, so coming back from a coin
 * lands on the segment the user was in.
 */
export function useMarketKind(): [MarketKind, (kind: MarketKind) => void] {
  const kind = useSyncExternalStore(
    subscribeMarketKind,
    getMarketKind,
    getServerMarketKind
  );

  useEffect(() => {
    hydrateMarketKind();
  }, []);

  return [kind, useCallback((next: MarketKind) => setMarketKind(next), [])];
}

/** Symbol the dashboard chart is showing, remembered per market kind. */
export function useChartSymbol(): [string, (symbol: string) => void] {
  const symbol = useSyncExternalStore(
    subscribeMarketKind,
    getChartSymbol,
    getServerChartSymbol
  );

  return [symbol, useCallback((next: string) => setChartSymbol(next), [])];
}
