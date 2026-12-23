"use client";

import { CRYPTO_ASSETS, FOREX_ASSETS, type MarketKind } from "@/lib/markets";

const KIND_KEY = "gfx.marketKind";
const CHART_KEY = "gfx.chartSymbol";

const DEFAULT_CHART: Record<MarketKind, string> = {
  forex: FOREX_ASSETS[0].symbol,
  crypto: CRYPTO_ASSETS[0].symbol,
};

/**
 * Module-level state so the Forex/Crypto tab and the dashboard chart survive
 * client navigation (market -> trade -> back), and sessionStorage so they also
 * survive a webview reload. Hydration stays safe because the first render on
 * both server and client uses these defaults; the stored values are applied in
 * an effect.
 */
let kind: MarketKind = "forex";
let chartSymbol: Record<MarketKind, string> = { ...DEFAULT_CHART };
let hydrated = false;

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeMarketKind(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMarketKind(): MarketKind {
  return kind;
}

export function getServerMarketKind(): MarketKind {
  return "forex";
}

export function setMarketKind(next: MarketKind) {
  if (next === kind) return;
  kind = next;
  try {
    window.sessionStorage.setItem(KIND_KEY, next);
  } catch {
    /* private mode */
  }
  emit();
}

export function getChartSymbol(): string {
  return chartSymbol[kind];
}

export function getServerChartSymbol(): string {
  return DEFAULT_CHART.forex;
}

export function setChartSymbol(symbol: string) {
  if (chartSymbol[kind] === symbol) return;
  chartSymbol = { ...chartSymbol, [kind]: symbol };
  try {
    window.sessionStorage.setItem(CHART_KEY, JSON.stringify(chartSymbol));
  } catch {
    /* private mode */
  }
  emit();
}

export function hydrateMarketKind() {
  if (hydrated) return;
  hydrated = true;
  try {
    const storedKind = window.sessionStorage.getItem(KIND_KEY);
    if (storedKind === "forex" || storedKind === "crypto") kind = storedKind;

    const storedChart = window.sessionStorage.getItem(CHART_KEY);
    if (storedChart) {
      const parsed = JSON.parse(storedChart) as Partial<Record<MarketKind, string>>;
      chartSymbol = {
        forex: assetExists("forex", parsed.forex) ? parsed.forex! : DEFAULT_CHART.forex,
        crypto: assetExists("crypto", parsed.crypto) ? parsed.crypto! : DEFAULT_CHART.crypto,
      };
    }
  } catch {
    /* ignore corrupt storage */
  }
  emit();
}

function assetExists(of: MarketKind, symbol?: string) {
  if (!symbol) return false;
  const list = of === "forex" ? FOREX_ASSETS : CRYPTO_ASSETS;
  return list.some((asset) => asset.symbol === symbol);
}
