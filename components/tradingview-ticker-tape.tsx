"use client";

import React, { useEffect, useRef, useState } from "react";

function useResolvedTheme(propTheme?: "light" | "dark") {
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
    propTheme ?? "dark"
  );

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

  return resolvedTheme;
}

export function TradingViewTickerTape({
  theme: propTheme,
  compact = false,
  className = "",
}: {
  theme?: "light" | "dark";
  compact?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = useResolvedTheme(propTheme);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      symbols: [
        { proName: "FX_IDC:EURUSD", title: "EUR/USD" },
        { proName: "FX_IDC:GBPUSD", title: "GBP/USD" },
        { proName: "FX_IDC:USDJPY", title: "USD/JPY" },
        { proName: "COINBASE:BTCUSD", title: "BTC/USD" },
        { proName: "COINBASE:ETHUSD", title: "ETH/USD" },
        { proName: "TVC:GOLD", title: "Gold" },
      ],
      showSymbolLogo: !compact,
      colorTheme: theme,
      isTransparent: true,
      displayMode: compact ? "compact" : "adaptive",
      locale: "en",
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [theme, compact]);

  return (
    <div
      className={`tradingview-widget-container w-full border-b border-border bg-background/50 backdrop-blur-sm ${
        compact ? "h-[26px] overflow-hidden" : "min-h-[46px]"
      } ${className}`}
    >
      <div
        ref={containerRef}
        className={`tradingview-widget-container__widget ${
          compact ? "origin-top-left scale-[0.78] w-[128.2%]" : ""
        }`}
      />
    </div>
  );
}
