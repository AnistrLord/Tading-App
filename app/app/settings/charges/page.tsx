"use client";

import { SettingsSubpage } from "@/components/settings-subpage";
import { TradeChargesView } from "@/components/trade-charges-view";
import { formatUsdFromInr } from "@/lib/fund";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";

export default function SettingsChargesPage() {
  return (
    <SettingsSubpage
      title="Trade & Charges"
      subtitle={`${formatUsdFromInr(TRADE_CHARGE_INR)} on every buy and sell · ${formatUsdFromInr(TRADE_CHARGE_INR * 2)} round trip`}
    >
      <TradeChargesView />
    </SettingsSubpage>
  );
}
