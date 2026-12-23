"use client";

import { SettingsSubpage } from "@/components/settings-subpage";

export default function AboutCompanyPage() {
  return (
    <SettingsSubpage title="About Company" subtitle="Details Of Company">
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <p className="text-lg font-extrabold">Trade India</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A multi-asset desk for stocks, commodities, forex, indices, and crypto. Built for traders
          who want speed without extra noise.
        </p>
        <div className="grid gap-3 border-t border-border pt-4 text-sm">
          <p>
            <span className="text-muted-foreground">Entity </span>
            <span className="font-bold">Trade India</span>
          </p>
          <p>
            <span className="text-muted-foreground">Focus </span>
            <span className="font-bold">18,000+ markets · live execution</span>
          </p>
          <p>
            <span className="text-muted-foreground">Wallet </span>
            <span className="font-bold">INR deposits, UPI / bank rails</span>
          </p>
        </div>
      </div>
    </SettingsSubpage>
  );
}
