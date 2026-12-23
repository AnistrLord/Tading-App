"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Ban, Pencil, Trash2, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getAssetBySymbol, ALL_ASSETS } from "@/lib/markets";
import { formatInr } from "@/lib/fund";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AdminTrade {
  _id: string;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  currentPnl?: number;
  status: "pending" | "open" | "closed" | "cancelled";
  orderType?: "market" | "limit";
  limitPrice?: number;
  triggerSide?: "at_or_above" | "at_or_below";
  createdAt: string;
  filledAt?: string;
  cancelledAt?: string;
  closedAt?: string;
  openFee?: number;
  closeFee?: number;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
  };
}

type StatusFilter = "all" | "pending" | "open" | "closed";

interface AdminUser {
  _id: string;
  createdAt?: string;
}

interface TradeForm {
  symbol: string;
  direction: "buy" | "sell";
  status: "pending" | "open" | "closed" | "cancelled";
  limitPrice: string;
  lot: string;
  entryPrice: string;
  units: string;
  closePrice: string;
  pnl: string;
  openFee: string;
  closeFee: string;
  createdAt: string;
  closedAt: string;
}

/** Converts an ISO date string to the value format <input type="datetime-local"> expects, in local time. */
function toDateTimeLocal(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Margin, in rupees, that one lot represents. */
const INR_PER_LOT = 10000;

function lotSize(trade: { amount: number }) {
  return Math.max(1, Math.round(Number(trade.amount) / INR_PER_LOT) || 1);
}

/** A resting limit and an open position both hold margin; a cancelled order was refunded
 *  when it was cancelled and a closed one settled on exit. */
function holdsMargin(status: AdminTrade["status"]) {
  return status === "pending" || status === "open";
}

/** The lot shown in the modal is a rounded view of the held margin, so most tickets seed a lot
 *  that does not multiply back to their exact amount. Only a lot the admin actually edited may
 *  resize the margin. */
function lotWasEdited(trade: AdminTrade, lot: string) {
  return Number(lot) !== lotSize(trade);
}

function marginNote(trade: AdminTrade, lot: string) {
  const value = Number(lot);
  if (!lotWasEdited(trade, lot) || !Number.isInteger(value) || value < 1) {
    return `Margin held: ${formatInr(trade.amount)} · lot is rounded from the margin (1 lot = ${formatInr(INR_PER_LOT)})`;
  }
  const next = value * INR_PER_LOT;
  if (!holdsMargin(trade.status)) {
    return `Margin ${formatInr(trade.amount)} → ${formatInr(next)} · ticket is ${trade.status}, the wallet is not touched`;
  }
  const delta = next - trade.amount;
  return `Margin ${formatInr(trade.amount)} → ${formatInr(next)} · ${formatInr(Math.abs(delta))} ${delta > 0 ? "debited from" : "credited to"} the client wallet`;
}

function qtyDisplay(units: number) {
  return units.toLocaleString("en-IN", {
    maximumFractionDigits: units >= 1 ? 2 : 6,
  });
}

function pairLabel(symbol: string) {
  return getAssetBySymbol(symbol)?.pair ?? symbol;
}

function formatTicketDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPriceRupee(price: number) {
  return `₹ ${price.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 5,
  })}`;
}

function tradeToForm(trade: AdminTrade): TradeForm {
  return {
    symbol: trade.symbol,
    direction: trade.direction,
    status: trade.status,
    limitPrice: trade.limitPrice !== undefined ? String(trade.limitPrice) : "",
    lot: String(lotSize(trade)),
    entryPrice: String(trade.entryPrice ?? ""),
    units: String(trade.units ?? ""),
    closePrice: trade.closePrice !== undefined ? String(trade.closePrice) : "",
    pnl: String(trade.currentPnl ?? trade.pnl ?? 0),
    openFee: trade.openFee !== undefined ? String(trade.openFee) : "",
    closeFee: trade.closeFee !== undefined ? String(trade.closeFee) : "",
    createdAt: toDateTimeLocal(trade.createdAt),
    closedAt: toDateTimeLocal(trade.closedAt),
  };
}

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground outline-none focus:border-[var(--gold-bright)]";
const labelClass = "block text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

function AdminTradesView() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");

  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>(
    initialStatus === "open" || initialStatus === "closed" || initialStatus === "pending"
      ? initialStatus
      : "all"
  );

  const [editingTrade, setEditingTrade] = useState<AdminTrade | null>(null);
  const [form, setForm] = useState<TradeForm | null>(null);
  const [deletingTrade, setDeletingTrade] = useState<AdminTrade | null>(null);
  const [cancellingTrade, setCancellingTrade] = useState<AdminTrade | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const [tradesRes, usersRes] = await Promise.all([
        fetch("/api/admin/trades"),
        fetch("/api/admin/users"),
      ]);
      if (!tradesRes.ok) {
        setError(
          tradesRes.status === 403
            ? "Forbidden: admin access required."
            : "Failed to load trades."
        );
        return;
      }
      const data = await tradesRes.json();
      setTrades(data.trades || []);
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }
    } catch {
      setError("Failed to load trades.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user) router.replace("/admin/login");
      else if (!isAdmin) router.replace("/app/dashboard");
    }
  }, [authLoading, user, isAdmin, router]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    void load();
  }, [user, isAdmin, load]);

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] text-white">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-[var(--gold-bright)] animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-gray-400 font-medium">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  const filteredTrades = trades.filter((t) => filter === "all" || t.status === filter);

  const clientIdByUserId = new Map<string, number>();
  [...users]
    .sort(
      (a, b) =>
        new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    )
    .forEach((acc, i) => clientIdByUserId.set(String(acc._id), i + 1));

  const clientIdFor = (trade: AdminTrade) => {
    const id = trade.userId?._id;
    if (!id) return "—";
    return String(clientIdByUserId.get(String(id)) ?? "—");
  };

  const openEdit = (trade: AdminTrade) => {
    setModalError(null);
    setDeletingTrade(null);
    setCancellingTrade(null);
    setEditingTrade(trade);
    setForm(tradeToForm(trade));
  };

  const openDelete = (trade: AdminTrade) => {
    setModalError(null);
    setEditingTrade(null);
    setForm(null);
    setCancellingTrade(null);
    setDeletingTrade(trade);
  };

  const openCancel = (trade: AdminTrade) => {
    setModalError(null);
    setEditingTrade(null);
    setForm(null);
    setDeletingTrade(null);
    setCancellingTrade(trade);
  };

  const closeModal = (force = false) => {
    if (submitting && !force) return;
    setEditingTrade(null);
    setForm(null);
    setDeletingTrade(null);
    setCancellingTrade(null);
    setModalError(null);
  };

  const updateForm = (patch: Partial<TradeForm>) => {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const submitEdit = async () => {
    if (!editingTrade || !form) return;
    setModalError(null);

    const numericFields: (keyof TradeForm)[] = [
      "lot",
      "limitPrice",
      "entryPrice",
      "units",
      "closePrice",
      "pnl",
      "openFee",
      "closeFee",
    ];
    for (const field of numericFields) {
      const value = form[field];
      if (value !== "" && isNaN(Number(value))) {
        setModalError(`${field} must be a number.`);
        return;
      }
    }
    if (!form.symbol.trim()) {
      setModalError("Symbol cannot be empty.");
      return;
    }
    const lotEdited = lotWasEdited(editingTrade, form.lot);
    const lot = Number(form.lot);
    if (lotEdited && (!Number.isInteger(lot) || lot < 1)) {
      setModalError("Lot size must be a whole number of 1 or more.");
      return;
    }

    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        symbol: form.symbol.trim().toUpperCase(),
        direction: form.direction,
        status: form.status,
        limitPrice: form.limitPrice === "" ? null : Number(form.limitPrice),
        entryPrice: Number(form.entryPrice),
        units: Number(form.units),
        openFee: form.openFee === "" ? 0 : Number(form.openFee),
        closeFee: form.closeFee === "" ? 0 : Number(form.closeFee),
        closePrice: form.closePrice === "" ? null : Number(form.closePrice),
        pnl: form.pnl === "" ? 0 : Number(form.pnl),
        createdAt: form.createdAt ? new Date(form.createdAt).toISOString() : undefined,
        closedAt: form.closedAt ? new Date(form.closedAt).toISOString() : null,
      };

      // Leaving `amount` out keeps the held margin exactly as it is; sending it makes the API
      // move the difference in or out of the client wallet.
      if (lotEdited) body.amount = lot * INR_PER_LOT;

      const res = await fetch(`/api/admin/trades/${editingTrade._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Failed to update trade.");
        return;
      }
      await load();
      closeModal(true);
    } catch {
      setModalError("Failed to update trade.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitCancel = async () => {
    if (!cancellingTrade) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/trades/${cancellingTrade._id}/cancel`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(data.error || "Failed to cancel order.");
        return;
      }
      await load();
      closeModal(true);
    } catch {
      setModalError("Failed to cancel order.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitDelete = async () => {
    if (!deletingTrade) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/trades/${deletingTrade._id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(data.error || "Failed to delete trade.");
        return;
      }
      await load();
      closeModal(true);
    } catch {
      setModalError("Failed to delete trade.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-1">
        <div className="flex items-end justify-between gap-3">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={14} />
              Admin
            </Link>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight">Ticket Check</h1>
          </div>

          <div className="flex rounded-full border border-border bg-muted/30 p-0.5">
            {(["all", "pending", "open", "closed"] as StatusFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-semibold capitalize",
                  filter === f
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <Card className="border-red-500/20 bg-red-500/5 text-center p-8">
            <CardContent className="pt-6">
              <p className="text-red-500 font-semibold">{error}</p>
            </CardContent>
          </Card>
        ) : loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading trades...</p>
        ) : filteredTrades.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No trades match this filter.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredTrades.map((t) => (
              <article
                key={t._id}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="px-4 pt-4 pb-3">
                  <p className="text-[15px] font-extrabold leading-snug tracking-tight">
                    {(t.userId?.fullName || "Deleted User").toUpperCase()}{" "}
                    <span className="font-medium text-muted-foreground">
                      (Client ID: {clientIdFor(t)})
                    </span>
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-[0.12em] uppercase",
                          t.direction === "buy"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        )}
                      >
                        {t.direction}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="truncate text-sm font-semibold">{pairLabel(t.symbol)}</span>
                      {t.status === "pending" && (
                        <span className="shrink-0 rounded-full border border-[var(--gold)]/35 bg-[var(--gold)]/10 px-2 py-0.5 text-[10px] font-black tracking-[0.12em] text-[var(--gold-soft)] uppercase">
                          Limit
                        </span>
                      )}
                      {t.status === "cancelled" && (
                        <span className="shrink-0 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-black tracking-[0.12em] text-muted-foreground uppercase">
                          Cancelled
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                      {formatTicketDate(t.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 border-t border-border px-2 py-3 sm:px-4">
                  <TicketStat label="Lot" value={String(lotSize(t))} />
                  <TicketStat label="Qty" value={qtyDisplay(t.units)} />
                  <TicketStat
                    label={t.status === "pending" ? "Limit" : "Price"}
                    value={formatPriceRupee(t.limitPrice ?? t.entryPrice)}
                  />
                </div>

                {t.status === "pending" && (
                  <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
                    Waiting — fills automatically{" "}
                    {t.triggerSide === "at_or_above" ? "at or above" : "at or below"}{" "}
                    {formatPriceRupee(t.limitPrice ?? t.entryPrice)}. Margin is already held.
                  </p>
                )}

                <div
                  className={cn(
                    "grid gap-2 border-t border-border px-3 py-2.5",
                    t.status === "pending" ? "grid-cols-3" : "grid-cols-2"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--gold)]/35 bg-[var(--gold)]/10 text-xs font-bold text-[var(--gold-soft)]"
                  >
                    <Pencil size={13} />
                    Update
                  </button>
                  {t.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => openCancel(t)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/40 text-xs font-bold text-foreground"
                    >
                      <Ban size={13} />
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openDelete(t)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 text-xs font-bold text-rose-600 dark:text-rose-400"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {editingTrade && form && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => closeModal()}
        >
          <form
            className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              void submitEdit();
            }}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h3 className="text-base font-semibold text-foreground">Update ticket</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {pairLabel(editingTrade.symbol)} · {editingTrade.direction.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => closeModal()}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto px-4 py-4">
              <div className="rounded-xl border border-border bg-muted/25 px-3.5 py-3">
                <p className="text-[15px] font-extrabold tracking-tight">
                  {(editingTrade.userId?.fullName || "Deleted User").toUpperCase()}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Client ID: {clientIdFor(editingTrade)}
                </p>
              </div>

              <div className="grid gap-1.5">
                <span className={labelClass}>Trade type</span>
                <Select
                  value={form.direction}
                  onValueChange={(value) => {
                    if (value === "buy" || value === "sell") updateForm({ direction: value });
                  }}
                >
                  <SelectTrigger className={cn(inputClass, "mt-0 justify-between")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="buy">BUY</SelectItem>
                    <SelectItem value="sell">SELL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-1.5">
                <span className={labelClass}>Pair</span>
                <Select
                  value={form.symbol}
                  onValueChange={(value) => {
                    if (value) updateForm({ symbol: value });
                  }}
                >
                  <SelectTrigger className={cn(inputClass, "mt-0 justify-between")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_ASSETS.map((asset) => (
                      <SelectItem key={asset.symbol} value={asset.symbol}>
                        {asset.pair}
                      </SelectItem>
                    ))}
                    {!ALL_ASSETS.some((asset) => asset.symbol === form.symbol) && form.symbol ? (
                      <SelectItem value={form.symbol}>{form.symbol}</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>

              <label className={labelClass}>
                Lot size
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.lot}
                  onChange={(e) => updateForm({ lot: e.target.value })}
                  className={inputClass}
                />
                <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-muted-foreground">
                  {marginNote(editingTrade, form.lot)}
                </span>
              </label>

              <label className={labelClass}>
                Qty
                <input
                  type="number"
                  step="any"
                  value={form.units}
                  onChange={(e) => updateForm({ units: e.target.value })}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Price (₹)
                <input
                  type="number"
                  step="0.00001"
                  value={form.entryPrice}
                  onChange={(e) => updateForm({ entryPrice: e.target.value })}
                  className={inputClass}
                />
              </label>

              {editingTrade.status === "pending" && (
                <label className={labelClass}>
                  Limit price
                  <input
                    type="number"
                    step="0.00001"
                    value={form.limitPrice}
                    onChange={(e) =>
                      updateForm({ limitPrice: e.target.value, entryPrice: e.target.value })
                    }
                    className={inputClass}
                  />
                  <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-muted-foreground">
                    The order fills on its own once the feed reaches this price.
                  </span>
                </label>
              )}

              <label className={labelClass}>
                Profit / Loss (₹)
                <input
                  type="number"
                  step="0.01"
                  value={form.pnl}
                  onChange={(e) => updateForm({ pnl: e.target.value })}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Date
                <input
                  type="datetime-local"
                  value={form.createdAt}
                  onChange={(e) => updateForm({ createdAt: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            {modalError && (
              <p className="px-4 text-sm font-semibold text-red-500" role="alert">
                {modalError}
              </p>
            )}

            <div className="flex flex-col gap-2 border-t border-border px-4 py-3">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save changes"}
              </Button>
              <Button type="button" variant="outline" onClick={() => closeModal()} disabled={submitting}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {cancellingTrade && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => closeModal()}
        >
          <form
            className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              void submitCancel();
            }}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h3 className="text-base font-semibold text-foreground">Cancel limit order</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {cancellingTrade.userId?.fullName || "Deleted User"} ·{" "}
                  {pairLabel(cancellingTrade.symbol)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => closeModal()}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 px-4 py-4 text-sm">
              <p className="text-muted-foreground">
                The order stops working and the held margin plus the open charge go back to the
                client wallet. The ticket stays in history as cancelled.
              </p>
              <div className="rounded-xl border border-border bg-muted/30 px-3 py-3">
                <p className="text-sm font-semibold">
                  {cancellingTrade.direction.toUpperCase()} · {pairLabel(cancellingTrade.symbol)}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Qty {qtyDisplay(cancellingTrade.units)} ·{" "}
                  {formatPriceRupee(cancellingTrade.limitPrice ?? cancellingTrade.entryPrice)}
                </p>
              </div>
            </div>

            {modalError && (
              <p className="px-4 pb-2 text-sm font-semibold text-red-500" role="alert">
                {modalError}
              </p>
            )}

            <div className="flex flex-col gap-2 border-t border-border px-4 py-3">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Cancelling..." : "Cancel order"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => closeModal()}
                disabled={submitting}
              >
                Keep order
              </Button>
            </div>
          </form>
        </div>
      )}

      {deletingTrade && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => closeModal()}
        >
          <form
            className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              void submitDelete();
            }}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h3 className="text-base font-semibold text-foreground">Delete trade</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {deletingTrade.userId?.fullName || "Deleted User"} · {deletingTrade.symbol}
                </p>
              </div>
              <button
                type="button"
                onClick={() => closeModal()}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 px-4 py-4 text-sm">
              <p className="text-muted-foreground">
                This removes the ticket. If it is still open, margin and the open fee go back to the
                client wallet.
              </p>
              <div className="rounded-xl border border-border bg-muted/30 px-3 py-3">
                <p className="font-extrabold uppercase">
                  {deletingTrade.userId?.fullName || "Deleted User"}
                  <span className="ml-1 font-semibold text-muted-foreground normal-case">
                    (Client ID: {clientIdFor(deletingTrade)})
                  </span>
                </p>
                <p className="mt-2 text-sm">
                  {deletingTrade.direction.toUpperCase()} · {pairLabel(deletingTrade.symbol)}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Lot {lotSize(deletingTrade)} · Qty {qtyDisplay(deletingTrade.units)} ·{" "}
                  {formatPriceRupee(deletingTrade.entryPrice)} · {formatTicketDate(deletingTrade.createdAt)}
                </p>
              </div>
            </div>

            {modalError && (
              <p className="px-4 pb-2 text-sm font-semibold text-red-500" role="alert">
                {modalError}
              </p>
            )}

            <div className="flex flex-col gap-2 border-t border-border px-4 py-3">
              <Button type="submit" variant="destructive" disabled={submitting}>
                {submitting ? "Deleting..." : "Delete trade"}
              </Button>
              <Button type="button" variant="outline" onClick={() => closeModal()} disabled={submitting}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}

export default function AdminTradesPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Loading trades...</p>}>
      <AdminTradesView />
    </Suspense>
  );
}

function TicketStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-1 text-center sm:text-left">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums sm:text-sm">{value}</p>
    </div>
  );
}
