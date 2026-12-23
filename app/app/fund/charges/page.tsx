"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TradeChargesView } from "@/components/trade-charges-view";
import { formatUsdFromInr } from "@/lib/fund";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";

export default function FundChargesPage() {
  return (
    <div className="-mx-4 -mt-4 min-h-full bg-background px-4 py-5 md:-mx-6 md:-mt-6 md:px-6">
      <div className="mx-auto w-full max-w-lg">
        <Link
          href="/app/fund"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground"
        >
          <ArrowLeft size={16} />
          Fund
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">Trade & Charges</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatUsdFromInr(TRADE_CHARGE_INR)} on every buy and sell · {formatUsdFromInr(TRADE_CHARGE_INR * 2)} round trip
        </p>
        <div className="mt-6">
          <TradeChargesView />
        </div>
      </div>
    </div>
  );
}
