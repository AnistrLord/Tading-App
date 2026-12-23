"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { TradingViewChart } from "@/components/tradingview-chart";
import { ChartSymbolPicker } from "@/components/chart-symbol-picker";
import { MarketQuoteRow } from "@/components/market-quote-row";
import { MarketKindSwitch } from "@/components/market-kind-switch";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { useChartSymbol, useMarketKind } from "@/hooks/use-market-kind";
import { useMarketSwipe } from "@/hooks/use-market-swipe";
import {
  CRYPTO_ASSETS,
  FOREX_ASSETS,
  type MarketAsset,
  type MarketKind,
} from "@/lib/markets";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { theme } = useTheme();

  const [marketType, setMarketType] = useMarketKind();
  const [chartSymbol, setChartSymbol] = useChartSymbol();
  const quotes = useLiveQuotes(true);

  const selectMarket = useCallback(
    (kind: MarketKind) => setMarketType(kind),
    [setMarketType]
  );
  const swipe = useMarketSwipe(marketType, selectMarket);

  const assets = marketType === "forex" ? FOREX_ASSETS : CRYPTO_ASSETS;
  const chartAsset =
    assets.find((asset) => asset.symbol === chartSymbol) ?? assets[0];

  const pickChart = useCallback(
    (asset: MarketAsset) => {
      if (asset.kind !== marketType) setMarketType(asset.kind);
      setChartSymbol(asset.symbol);
    },
    [marketType, setChartSymbol, setMarketType]
  );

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
      <div className="space-y-2 border-b border-border bg-background px-4 py-2 md:px-5">
        <MarketKindSwitch value={marketType} onChange={selectMarket} />
        <ChartSymbolPicker value={chartAsset} assets={assets} onSelect={pickChart} />
      </div>

      <TradingViewChart
        key={chartAsset.tvSymbol}
        symbol={chartAsset.tvSymbol}
        theme={theme}
        interval="60"
        className="h-[min(52vh,520px)] min-h-[320px] w-full bg-background"
      />

      <section className="flex-1 bg-background pb-4">
        <ul className="px-2">
          {assets.map((asset) => (
            <li key={asset.symbol} className="border-b border-border/70 last:border-b-0">
              <MarketQuoteRow
                asset={asset}
                quote={quotes[asset.symbol]}
                selected={asset.symbol === chartAsset.symbol}
                onSelect={() => {
                  setChartSymbol(asset.symbol);
                  router.push(`/app/trade/${asset.symbol}`);
                }}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
