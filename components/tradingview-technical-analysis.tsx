"use client";

import React, { useEffect, useRef } from "react";

interface TradingViewTechnicalAnalysisProps {
  symbol: string;
  theme: "light" | "dark";
  interval?: "1m" | "5m" | "15m" | "30m" | "1h" | "2h" | "4h" | "1D" | "1W" | "1M";
  className?: string;
}

export function TradingViewTechnicalAnalysis({
  symbol,
  theme,
  interval = "1D",
  className = "h-[425px]",
}: TradingViewTechnicalAnalysisProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      interval,
      width: "100%",
      isTransparent: true,
      height: "100%",
      symbol,
      showIntervalTabs: true,
      displayMode: "single",
      locale: "en",
      colorTheme: theme,
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [symbol, theme, interval]);

  return (
    <div className={`tradingview-widget-container w-full ${className}`}>
      <div
        ref={containerRef}
        className="tradingview-widget-container__widget h-full w-full"
      />
    </div>
  );
}
