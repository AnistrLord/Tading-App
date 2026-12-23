"use client";

import React, { useEffect, useRef, useState } from "react";

export function TradingViewForexCrossRates({
  theme: propTheme,
  className = "h-[450px]",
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
      "https://s3.tradingview.com/external-embedding/embed-widget-forex-cross-rates.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      width: "100%",
      height: "100%",
      currencies: ["EUR", "USD", "GBP", "JPY", "CHF", "AUD", "CAD", "NZD"],
      isTransparent: true,
      colorTheme: resolvedTheme,
      locale: "en",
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
