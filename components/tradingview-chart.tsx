"use client";

import React, { useEffect, useId, useRef } from "react";

declare global {
  interface Window {
    TradingView?: {
      widget: new (options: Record<string, unknown>) => { remove?: () => void };
    };
  }
}

interface TradingViewChartProps {
  symbol: string;
  theme: "light" | "dark";
  interval?: string;
  allowSymbolChange?: boolean;
  className?: string;
}

export function TradingViewChart({
  symbol,
  theme,
  interval = "D",
  allowSymbolChange = false,
  className = "h-[420px]",
}: TradingViewChartProps) {
  const reactId = useId().replace(/:/g, "");
  const containerId = `tv_chart_${reactId}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<{ remove?: () => void } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const scriptId = "tradingview-tv-js";

    const destroyWidget = () => {
      try {
        widgetRef.current?.remove?.();
      } catch {
        /* ignore */
      }
      widgetRef.current = null;
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };

    const initWidget = () => {
      if (cancelled || !containerRef.current || !window.TradingView) return;
      destroyWidget();
      try {
        widgetRef.current = new window.TradingView.widget({
          autosize: true,
          symbol,
          interval,
          timezone: "Etc/UTC",
          theme,
          style: "1",
          locale: "en",
          toolbar_bg: theme === "dark" ? "#0d0d0d" : "#ffffff",
          backgroundColor: theme === "dark" ? "#0d0d0d" : "#ffffff",
          enable_publishing: false,
          hide_top_toolbar: false,
          hide_legend: false,
          hide_side_toolbar: false,
          allow_symbol_change: allowSymbolChange,
          withdateranges: true,
          details: false,
          hotlist: false,
          calendar: false,
          container_id: containerId,
        });
      } catch (e) {
        console.error("TradingView widget initialization failed:", e);
      }
    };

    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://s3.tradingview.com/tv.js";
      script.type = "text/javascript";
      script.async = true;
      script.onload = initWidget;
      document.head.appendChild(script);
    } else if (window.TradingView) {
      initWidget();
    } else {
      script.addEventListener("load", initWidget);
    }

    return () => {
      cancelled = true;
      script?.removeEventListener("load", initWidget);
      destroyWidget();
    };
  }, [symbol, theme, interval, allowSymbolChange, containerId]);

  return (
    <div className={`w-full overflow-hidden bg-background ${className}`}>
      <div ref={containerRef} id={containerId} className="h-full w-full" />
    </div>
  );
}
