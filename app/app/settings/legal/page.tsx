"use client";

import { SettingsSubpage } from "@/components/settings-subpage";

export default function LegalSettingsPage() {
  return (
    <SettingsSubpage title="Legal" subtitle="Policy">
      <article className="space-y-4 rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed">
        <p className="text-base font-extrabold">Trading policy</p>
        <p className="text-muted-foreground">
          Trade India is a simulated trading portal for funded practice. Market prices are live
          references. Fills, margin, and payouts are subject to desk review.
        </p>
        <p className="text-base font-extrabold">Deposits & withdrawals</p>
        <p className="text-muted-foreground">
          Manual UPI, scanner, and bank deposits stay pending until an admin approves the request.
          Do not send funds to any ID that is not shown in the Fund flow.
        </p>
        <p className="text-base font-extrabold">Data</p>
        <p className="text-muted-foreground">
          Account, KYC, and payment records are used only to operate this portal. Screenshots
          uploaded for deposits are stored for verification.
        </p>
      </article>
    </SettingsSubpage>
  );
}
