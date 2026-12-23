"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatInr } from "@/lib/fund";

type PaymentItem = {
  _id: string;
  type: "deposit" | "withdrawal";
  amount: number;
  status: "pending" | "approved" | "rejected";
  payoutMethod?: string;
  payoutDetails?: string;
  utr?: string;
  adminNote?: string;
  source?: "client" | "admin";
  createdAt: string;
};

function statusClass(status: string) {
  if (status === "approved") return "bg-green-500/10 text-green-500 border-green-500/30";
  if (status === "rejected") return "bg-red-500/10 text-red-500 border-red-500/30";
  return "bg-[rgba(211,168,47,0.12)] text-[var(--gold-soft)] border-[rgba(211,168,47,0.35)]";
}

function HistoryList() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const kind = searchParams.get("type") === "withdrawal" ? "withdrawal" : "deposit";
  const [payments, setPayments] = useState<PaymentItem[]>([]);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/payments")
      .then((res) => (res.ok ? res.json() : { payments: [] }))
      .then((data) => setPayments(data.payments || []));
  }, [user]);

  const rows = useMemo(
    () => payments.filter((item) => item.type === kind),
    [payments, kind]
  );

  if (!user) return null;

  return (
    <div className="-mx-4 -mt-4 min-h-full bg-background px-4 py-5 md:-mx-6 md:-mt-6 md:px-6">
      <div className="mx-auto w-full max-w-lg">
        <Link
          href="/app/fund"
          className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"
        >
          <ArrowLeft size={16} />
          Fund
        </Link>
        <h1 className="text-xl font-bold">
          {kind === "withdrawal" ? "Withdraw History" : "Deposit History"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {kind === "withdrawal"
            ? "Check your withdrawal history"
            : "Check your deposit history"}
        </p>

        {rows.length === 0 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">No requests yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {rows.map((item) => (
              <article key={item._id} className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-base font-bold tabular-nums">{formatInr(item.amount)}</p>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${statusClass(item.status)}`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
                {item.payoutDetails ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.payoutMethod ? `${item.payoutMethod.toUpperCase()} · ` : ""}
                    {item.payoutDetails}
                  </p>
                ) : null}
                {item.utr ? (
                  <p className="mt-1 text-xs text-muted-foreground">UTR: {item.utr}</p>
                ) : null}
                {item.adminNote ? (
                  <p
                    className={`mt-1 text-xs ${
                      item.status === "rejected"
                        ? "font-semibold text-red-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.status === "rejected" ? "Rejection reason: " : "Note: "}
                    {item.adminNote}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function FundHistoryPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Loading history...</p>}>
      <HistoryList />
    </Suspense>
  );
}
