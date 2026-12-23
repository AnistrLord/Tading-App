"use client";

import React, { useEffect, useRef, useState } from "react";

interface TradingViewSymbolOverviewProps {
  symbol: string;
  theme?: "light" | "dark";
  className?: string;
}

export function TradingViewSymbolOverview({
  symbol,
  theme: propTheme,
  className = "h-[320px]",
}: TradingViewSymbolOverviewProps) {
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
      "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
    script.type = "text/javascript";
    script.async = true;

    const displayName = symbol.includes(":") ? symbol.split(":")[1] : symbol;

    script.innerHTML = JSON.stringify({
      symbols: [[displayName, symbol]],
      chartOnly: false,
      width: "100%",
      height: "100%",
      locale: "en",
      colorTheme: resolvedTheme,
      autosize: true,
      showVolume: false,
      showMA: false,
      hideDateRanges: false,
      hideMarketStatus: false,
      hideSymbolLogo: false,
      scalePosition: "right",
      scaleMode: "Normal",
      fontFamily:
        "-apple-system, BlinkMacSystemFont, Trebuchet MS, Roboto, Ubuntu, sans-serif",
      fontSize: "10",
      noTimeScale: false,
      valuesTracking: "1",
      changeMode: "price-and-percent",
      chartType: "area",
      maLineColor: "#2962FF",
      maLineWidth: 1,
      maLength: 9,
      headerFontSize: "medium",
      backgroundColor: "rgba(0, 0, 0, 0)",
      gridLineColor:
        resolvedTheme === "dark"
          ? "rgba(240, 243, 250, 0.06)"
          : "rgba(42, 46, 57, 0.06)",
      lineWidth: 2,
      lineColor: "#d3a82f",
      topColor: "rgba(211, 168, 47, 0.15)",
      bottomColor: "rgba(211, 168, 47, 0)",
      isTransparent: true,
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [symbol, resolvedTheme]);

  return (
    <div className={`tradingview-widget-container w-full ${className}`}>
      <div
        ref={containerRef}
        className="tradingview-widget-container__widget h-full w-full"
      />
    </div>
  );
}
