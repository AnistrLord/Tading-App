"use client";

import React, { useEffect, useRef, useState } from "react";

export function TradingViewMarketOverview({
  theme: propTheme,
  className = "h-[480px]",
}: {
  theme?: "light" | "dark";
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    if (propTheme) {
      setResolvedTheme(propTheme);
      return;
    }

    const updateTheme = () => {
      setResolvedTheme(
        document.documentElement.classList.contains("dark") ? "dark" : "light"
      );
    };

    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [propTheme]);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: resolvedTheme,
      dateRange: "12M",
      showChart: true,
      locale: "en",
      largeChartUrl: "",
      isTransparent: true,
      showSymbolLogo: true,
      showFloatingTooltip: false,
      width: "100%",
      height: "100%",
      plotLineColorGrowing: "rgba(211, 168, 47, 1)",
      plotLineColorFalling: "rgba(211, 168, 47, 1)",
      gridLineColor: "rgba(42, 46, 57, 0)",
      scaleFontColor: "rgba(120, 123, 134, 1)",
      belowLineFillColorGrowing: "rgba(211, 168, 47, 0.12)",
      belowLineFillColorFalling: "rgba(211, 168, 47, 0.12)",
      belowLineFillColorGrowingBottom: "rgba(211, 168, 47, 0)",
      belowLineFillColorFallingBottom: "rgba(211, 168, 47, 0)",
      symbolActiveColor: "rgba(211, 168, 47, 0.12)",
      tabs: [
        {
          title: "Forex",
          symbols: [
            { s: "FX_IDC:EURUSD", d: "EUR/USD" },
            { s: "FX_IDC:GBPUSD", d: "GBP/USD" },
            { s: "FX_IDC:USDJPY", d: "USD/JPY" },
            { s: "FX_IDC:AUDUSD", d: "AUD/USD" },
            { s: "FX_IDC:USDCAD", d: "USD/CAD" },
            { s: "FX_IDC:USDCHF", d: "USD/CHF" },
          ],
          originalTitle: "Forex",
        },
        {
          title: "Crypto",
          symbols: [
            { s: "COINBASE:BTCUSD", d: "BTC/USD" },
            { s: "COINBASE:ETHUSD", d: "ETH/USD" },
            { s: "COINBASE:SOLUSD", d: "SOL/USD" },
            { s: "BINANCE:BNBUSDT", d: "BNB/USDT" },
          ],
          originalTitle: "Crypto",
        },
        {
          title: "Commodities",
          symbols: [
            { s: "TVC:GOLD", d: "Gold" },
            { s: "TVC:SILVER", d: "Silver" },
            { s: "TVC:USOIL", d: "Crude Oil" },
          ],
          originalTitle: "Commodities",
        },
      ],
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [resolvedTheme]);

  return (
    <div className={`tradingview-widget-container w-full ${className}`}>
      <div
        ref={containerRef}
        className="tradingview-widget-container__widget h-full w-full"
      />
    </div>
  );
}
