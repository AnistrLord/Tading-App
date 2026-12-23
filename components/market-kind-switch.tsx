"use client";

import { cn } from "@/lib/utils";
import type { MarketKind } from "@/lib/markets";

export function MarketKindSwitch({
  value,
  onChange,
}: {
  value: MarketKind;
  onChange: (kind: MarketKind) => void;
}) {
  return (
    <div className="relative grid h-9 w-full grid-cols-2 overflow-hidden rounded-full border border-border bg-background">
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 w-1/2 rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,.25)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
          value === "forex"
            ? "translate-x-0 bg-[linear-gradient(135deg,#38bdf8,#2563eb_50%,#1d4ed8)]"
            : "translate-x-full bg-[linear-gradient(135deg,#f59e0b,#d97706_45%,#b45309)]"
        )}
      />
      <button
        type="button"
        onClick={() => onChange("forex")}
        className={cn(
          "relative z-10 h-full text-[11px] font-black tracking-[0.18em] uppercase transition-colors duration-300",
          value === "forex" ? "text-white" : "text-foreground/50 hover:text-foreground"
        )}
      >
        Forex
      </button>
      <button
        type="button"
        onClick={() => onChange("crypto")}
        className={cn(
          "relative z-10 h-full text-[11px] font-black tracking-[0.18em] uppercase transition-colors duration-300",
          value === "crypto" ? "text-white" : "text-foreground/50 hover:text-foreground"
        )}
      >
        Crypto
      </button>
    </div>
  );
}
