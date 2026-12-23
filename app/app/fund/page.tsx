"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ChevronRight,
  CreditCard,
  Receipt,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatInr, formatUsdFromInr, inrToUsd } from "@/lib/fund";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";
import { cn } from "@/lib/utils";

export default function FundPage() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [balanceUsd, setBalanceUsd] = useState<number | undefined>();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const walletRes = await fetch("/api/wallet");
    if (walletRes.ok) {
      const data = await walletRes.json();
      setBalance(Number(data.balance) || 0);
      setBalanceUsd(typeof data.balanceUsd === "number" ? data.balanceUsd : undefined);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
  }, [user, load]);

  const availableUsd = useMemo(
    () => balanceUsdText(balanceUsd ?? inrToUsd(balance)),
    [balance, balanceUsd]
  );

  const submitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid withdrawal amount.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/payments/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Withdrawal request failed.");
        return;
      }
      setMessage("Withdrawal submitted. Your balance will be debited once an admin approves it.");
      setWithdrawAmount("");
      setWithdrawOpen(false);
      await load();
    } catch {
      setError("Server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;
  const hasBankDetails = Boolean(
    user.bankName?.trim() && user.accountNumber?.trim() && user.ifsc?.trim()
  );

  return (
    <div className="-mx-4 -mt-4 flex min-h-full flex-col bg-background px-4 py-5 md:-mx-6 md:-mt-6 md:px-6">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card">
          <BalanceCell label="Available Balance" inr={balance} usd={availableUsd} />
          <div className="relative">
            <span className="absolute inset-y-5 left-0 w-px bg-border" />
            <BalanceCell label="Margin Balance" inr={balance} usd={availableUsd} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/app/fund/add"
            className="flex h-12 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background"
          >
            Add Fund
          </Link>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setWithdrawOpen(true);
            }}
            className="flex h-12 items-center justify-center rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white shadow-[0_10px_26px_rgba(179,139,31,.35)]"
          >
            Withdraw
          </button>
        </div>

        {error ? (
          <p className="text-sm font-semibold text-[#e11d48]" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="text-sm font-semibold text-[#16a34a]">{message}</p>
        ) : null}

        <Link href="/app/fund/history?type=withdrawal" className={historyTileClass}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/40">
            <Wallet size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Withdraw History</span>
            <span className="block text-xs text-muted-foreground">Check your withdrawal history</span>
          </span>
          <ChevronRight size={18} className="text-muted-foreground" />
        </Link>

        <Link href="/app/fund/history?type=deposit" className={historyTileClass}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/40">
            <CreditCard size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Deposit History</span>
            <span className="block text-xs text-muted-foreground">Check your deposit history</span>
          </span>
          <ChevronRight size={18} className="text-muted-foreground" />
        </Link>

        <Link href="/app/fund/charges" className={historyTileClass}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/40">
            <Receipt size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Trade and charges</span>
            <span className="block text-xs text-muted-foreground">
              {formatUsdFromInr(TRADE_CHARGE_INR)} per buy or sell · {formatUsdFromInr(TRADE_CHARGE_INR * 2)} round trip
            </span>
          </span>
          <ChevronRight size={18} className="text-muted-foreground" />
        </Link>
      </div>

      {/* Portal to <body> so the dialog sits above the fixed mobile bottom nav. */}
      {withdrawOpen ? createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:items-center">
          <form
            onSubmit={submitWithdraw}
            className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl"
          >
            <h2 className="text-xl font-bold">Withdraw</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Request a payout to your registered bank account. Your wallet is debited only
              after an admin approves the request.
            </p>
            <label className="mt-5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Amount (INR)
            </label>
            <input
              className={fieldClass}
              type="number"
              min="1"
              step="0.01"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              required
            />
            <p className="mt-4 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Credit to bank account
            </p>
            {hasBankDetails ? (
              <dl className="mt-1.5 space-y-1.5 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
                <BankRow label="Account holder" value={user.fullName} />
                <BankRow label="Bank" value={user.bankName} />
                <BankRow label="Account no." value={user.accountNumber} />
                <BankRow label="IFSC" value={user.ifsc?.toUpperCase()} />
              </dl>
            ) : (
              <p className="mt-1.5 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm text-[#e11d48]">
                No bank details on your profile. Please contact support to add them before
                withdrawing.
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !hasBankDetails}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white disabled:opacity-60"
            >
              {loading ? "Submitting..." : "Submit withdrawal"}
            </button>
            <button
              type="button"
              onClick={() => setWithdrawOpen(false)}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-full border border-border text-sm font-semibold"
            >
              Cancel
            </button>
          </form>
        </div>,
        document.body
      ) : null}
    </div>
  );
}

/** Sign after the symbol, matching the rupee line above it: $-33.86. */
function balanceUsdText(amountUsd: number) {
  return `$${amountUsd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function BalanceCell({ label, inr, usd }: { label: string; inr: number; usd: string }) {
  return (
    <div className="px-4 py-5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-2 text-[22px] font-extrabold tracking-tight text-foreground tabular-nums">
        {formatInr(inr)}
      </p>
      <p className="mt-1 text-sm text-muted-foreground tabular-nums">{usd}</p>
    </div>
  );
}

function BankRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-all">{value}</dd>
    </div>
  );
}

const historyTileClass = cn(
  "flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-left"
);

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-[var(--gold-bright)]";
