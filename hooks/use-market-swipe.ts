"use client";

import { useCallback } from "react";

import type { MarketKind } from "@/lib/markets";
import { useHorizontalSwipe } from "@/hooks/use-horizontal-swipe";

export function useMarketSwipe(
  value: MarketKind,
  onChange: (kind: MarketKind) => void
) {
  return useHorizontalSwipe(
    useCallback(
      (direction) => {
        if (direction === "left" && value === "forex") onChange("crypto");
        if (direction === "right" && value === "crypto") onChange("forex");
      },
      [onChange, value]
    )
  );
}
