"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldAlert,
  UserCheck,
  Wallet,
  ArrowDownToLine,
  TrendingUp,
  Clock,
  Search,
  ArrowRight,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BlurFade } from "@/components/ui/blur-fade";
import { FOREX_ASSETS, CRYPTO_ASSETS } from "@/lib/markets";

const ALL_ASSETS = [...FOREX_ASSETS, ...CRYPTO_ASSETS];

interface AdminTrade {
  _id: string;
  status: "pending" | "open" | "closed" | "cancelled";
}

interface AdminUser {
  _id: string;
}

interface AdminPayment {
  _id: string;
  type: "deposit" | "withdrawal";
}

interface AdminCardDef {
  label: string;
  value: number;
  linkLabel: string;
  href: string;
  icon: React.ReactNode;
}

interface AdminAccount {
  _id: string;
  fullName: string;
  email: string;
  mobile?: string;
  status?: "pending" | "active" | "rejected" | "suspended";
  createdAt?: string;
}

type ModalState =
  | { type: "trade"; account: AdminAccount }
  | { type: "deposit"; account: AdminAccount }
  | { type: "suspend"; account: AdminAccount }
  | { type: "delete"; account: AdminAccount }
  | null;

function statusTone(status?: string) {
  if (status === "active") return "bg-green-500/10 text-green-500 border border-green-500/30";
  if (status === "suspended" || status === "rejected")
    return "bg-red-500/10 text-red-500 border border-red-500/30";
  return "bg-amber-500/10 text-amber-500 border border-amber-500/30";
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [pendingUsers, setPendingUsers] = useState<AdminUser[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [tradeSymbol, setTradeSymbol] = useState(ALL_ASSETS[0].symbol);
  const [tradeDirection, setTradeDirection] = useState<"buy" | "sell">("buy");
  const [tradeOrderType, setTradeOrderType] = useState<"market" | "limit">("market");
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeQuantity, setTradeQuantity] = useState("");
  const [tradeLimitPrice, setTradeLimitPrice] = useState("");
  const [depositAmount, setDepositAmount] = useState("");

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [tradesRes, usersRes, paymentsRes, accountsRes] = await Promise.all([
        fetch("/api/admin/trades"),
        fetch("/api/admin/users?status=pending"),
        fetch("/api/admin/payments?status=pending"),
        fetch("/api/admin/users"),
      ]);

      if (!tradesRes.ok) {
        if (tradesRes.status === 403) {
          setError("Forbidden: You do not have administrator permissions.");
        } else {
          setError("Failed to fetch admin data.");
        }
        return;
      }

      const tradesData = await tradesRes.json();
      setTrades(tradesData.trades || []);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setPendingUsers(usersData.users || []);
      }

      if (paymentsRes.ok) {
        const paymentsData = await paymentsRes.json();
        setPayments(paymentsData.payments || []);
      }

      if (accountsRes.ok) {
        const accountsData = await accountsRes.json();
        setAccounts(accountsData.users || []);
      }
    } catch {
      setError("Error loading admin data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshTrades = useCallback(async () => {
    const res = await fetch("/api/admin/trades");
    if (res.ok) {
      const data = await res.json();
      setTrades(data.trades || []);
    }
  }, []);

  const refreshAccounts = useCallback(async () => {
    const [pendingRes, allRes] = await Promise.all([
      fetch("/api/admin/users?status=pending"),
      fetch("/api/admin/users"),
    ]);
    if (pendingRes.ok) {
      const data = await pendingRes.json();
      setPendingUsers(data.users || []);
    }
    if (allRes.ok) {
      const data = await allRes.json();
      setAccounts(data.users || []);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace("/admin/login");
      } else if (!isAdmin) {
        router.replace("/app/dashboard");
      }
    }
  }, [authLoading, user, isAdmin, router]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    void loadAll();
  }, [user, isAdmin, loadAll]);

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

  const depositCount = payments.filter((p) => p.type === "deposit").length;
  const withdrawalCount = payments.filter((p) => p.type === "withdrawal").length;
  const activeTradeCount = trades.filter((t) => t.status === "open").length;
  const pendingOrderCount = trades.filter((t) => t.status === "pending").length;

  const cards: AdminCardDef[] = [
    {
      label: "Inactive Accounts",
      value: pendingUsers.length,
      linkLabel: "View Accounts",
      href: "/admin/inactive",
      icon: <UserCheck size={18} />,
    },
    {
      label: "Deposit Request",
      value: depositCount,
      linkLabel: "Approve Reject Deposit",
      href: "/admin/deposits",
      icon: <Wallet size={18} />,
    },
    {
      label: "Withdrawal Request",
      value: withdrawalCount,
      linkLabel: "View Request",
      href: "/admin/withdrawals",
      icon: <ArrowDownToLine size={18} />,
    },
    {
      label: "Active Trade",
      value: activeTradeCount,
      linkLabel: "View Trade",
      href: "/admin/trades?status=open",
      icon: <TrendingUp size={18} />,
    },
    {
      label: "Pending Limit Orders",
      value: pendingOrderCount,
      linkLabel: "View Orders",
      href: "/admin/trades?status=pending",
      icon: <Clock size={18} />,
    },
  ];

  const clientIdByUserId = new Map<string, number>();
  [...accounts]
    .sort(
      (a, b) =>
        new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    )
    .forEach((acc, i) => clientIdByUserId.set(acc._id, i + 1));

  const searchLower = search.trim().toLowerCase();
  const filteredAccounts = accounts.filter((acc) => {
    if (!searchLower) return true;
    const clientId = String(clientIdByUserId.get(acc._id) ?? "");
    return (
      acc.fullName?.toLowerCase().includes(searchLower) ||
      acc.mobile?.toLowerCase().includes(searchLower) ||
      clientId.includes(searchLower)
    );
  });

  const closeModal = () => {
    if (submitting) return;
    setModal(null);
    setModalError(null);
    setTradeAmount("");
    setTradeQuantity("");
    setTradeLimitPrice("");
    setDepositAmount("");
  };

  const openTradeModal = (account: AdminAccount) => {
    setModalError(null);
    setTradeSymbol(ALL_ASSETS[0].symbol);
    setTradeDirection("buy");
    setTradeOrderType("market");
    setTradeAmount("");
    setTradeQuantity("");
    setTradeLimitPrice("");
    setModal({ type: "trade", account });
  };

  const openDepositModal = (account: AdminAccount) => {
    setModalError(null);
    setDepositAmount("");
    setModal({ type: "deposit", account });
  };

  const openSuspendModal = (account: AdminAccount) => {
    setModalError(null);
    setModal({ type: "suspend", account });
  };

  const openDeleteModal = (account: AdminAccount) => {
    setModalError(null);
    setModal({ type: "delete", account });
  };

  const submitTrade = async () => {
    if (!modal || modal.type !== "trade") return;
    setModalError(null);

    const isLimit = tradeOrderType === "limit";
    if (isLimit) {
      if (!tradeQuantity || isNaN(Number(tradeQuantity)) || Number(tradeQuantity) <= 0) {
        setModalError("Enter the quantity to buy or sell.");
        return;
      }
      if (!tradeLimitPrice || isNaN(Number(tradeLimitPrice)) || Number(tradeLimitPrice) <= 0) {
        setModalError("Enter the price this order should execute at.");
        return;
      }
    } else if (!tradeAmount || isNaN(Number(tradeAmount)) || Number(tradeAmount) <= 0) {
      setModalError("Enter a valid amount in USD.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: modal.account._id,
          symbol: tradeSymbol,
          direction: tradeDirection,
          orderType: tradeOrderType,
          ...(isLimit
            ? { quantity: Number(tradeQuantity), limitPrice: Number(tradeLimitPrice) }
            : { amount: Number(tradeAmount) }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Failed to place order.");
        return;
      }
      await refreshTrades();
      closeModal();
    } catch {
      setModalError("Failed to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitDeposit = async () => {
    if (!modal || modal.type !== "deposit") return;
    setModalError(null);
    if (!depositAmount || isNaN(Number(depositAmount)) || Number(depositAmount) <= 0) {
      setModalError("Enter a valid deposit amount.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/accounts/${modal.account._id}/deposit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(depositAmount) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Failed to credit deposit.");
        return;
      }
      closeModal();
    } catch {
      setModalError("Failed to credit deposit.");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmSuspend = async () => {
    if (!modal || modal.type !== "suspend") return;
    setModalError(null);
    const nextStatus = modal.account.status === "suspended" ? "active" : "suspended";
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${modal.account._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Failed to update account status.");
        return;
      }
      await refreshAccounts();
      closeModal();
    } catch {
      setModalError("Failed to update account status.");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!modal || modal.type !== "delete") return;
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${modal.account._id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(data.error || "Failed to delete account.");
        return;
      }
      setModal(null);
      await loadAll();
    } catch {
      setModalError("Failed to delete account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-5 max-w-6xl mx-auto py-2">
        <BlurFade inView>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <ShieldAlert size={20} className="text-[var(--gold)]" />
            Admin
          </h1>
        </BlurFade>

        {error ? (
          <Card className="border-red-500/20 bg-red-500/5 text-center p-8">
            <CardContent className="pt-6">
              <p className="text-red-500 font-semibold">{error}</p>
            </CardContent>
          </Card>
        ) : (
          <section className="grid grid-cols-2 gap-3 max-w-xl">
            {cards.map((card, i) => (
              <BlurFade key={card.href} delay={0.05 + i * 0.03} inView>
                <Link href={card.href} className="block">
                  <Card
                    size="sm"
                    className="py-0 border border-border transition-colors hover:border-[var(--gold)]/50 hover:bg-muted/20"
                  >
                    <CardContent className="flex flex-col gap-1.5 p-3">
                      <div className="dashboard-stat-icon !mb-0" data-tone="gold">
                        {card.icon}
                      </div>
                      <p className="text-sm text-muted-foreground">{card.label}</p>
                      <p className="text-2xl font-extrabold text-foreground leading-tight">
                        {loading ? "—" : card.value}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--gold-soft)]">
                        {card.linkLabel}
                        <ArrowRight size={12} />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              </BlurFade>
            ))}
          </section>
        )}

        <BlurFade delay={0.22} inView>
          <Card id="accounts" className="border border-border scroll-mt-24 overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <div className="relative max-w-md">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, client ID, or mobile..."
                  className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/15"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-muted/30 text-muted-foreground text-xs font-semibold uppercase">
                    <th className="px-4 py-2.5 whitespace-nowrap">Client ID</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Client Name</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Mobile</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        Loading accounts...
                      </td>
                    </tr>
                  ) : filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        No matching accounts.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => (
                      <tr
                        key={acc._id}
                        onClick={() => router.push(`/admin/users/${acc._id}`)}
                        className="cursor-pointer hover:bg-muted/10 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-muted-foreground font-medium">
                          {clientIdByUserId.get(acc._id)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(211,168,47,0.14)] text-xs font-bold text-[var(--gold-soft)]">
                              {acc.fullName?.[0]?.toUpperCase() || "?"}
                            </span>
                            <div className="min-w-0 flex flex-col">
                              <span className="font-semibold text-foreground truncate">
                                {acc.fullName}
                              </span>
                              <span className="text-xs text-muted-foreground truncate">
                                {acc.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                          {acc.mobile || "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold capitalize ${statusTone(
                              acc.status
                            )}`}
                          >
                            {acc.status || "active"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-nowrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openTradeModal(acc);
                              }}
                              className="whitespace-nowrap shrink-0 rounded-md border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--gold-soft)] transition hover:bg-[var(--gold)]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
                            >
                              New Trade
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDepositModal(acc);
                              }}
                              className="whitespace-nowrap shrink-0 rounded-md border border-green-500/30 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-500 transition hover:bg-green-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500"
                            >
                              Deposit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openSuspendModal(acc);
                              }}
                              className={`whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 ${
                                acc.status === "suspended"
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 focus-visible:outline-emerald-500"
                                  : "border-red-500/30 bg-red-500/10 text-red-500 hover:bg-red-500/20 focus-visible:outline-red-500"
                              }`}
                            >
                              {acc.status === "suspended" ? "Reactivate" : "Suspend"}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteModal(acc);
                              }}
                              className="whitespace-nowrap shrink-0 rounded-md border border-red-600/50 bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </BlurFade>
      </div>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {modal.type === "trade" &&
                  (tradeOrderType === "limit" ? "Place limit order" : "Open new trade")}
                {modal.type === "deposit" && "Credit deposit"}
                {modal.type === "suspend" &&
                  (modal.account.status === "suspended"
                    ? "Reactivate account"
                    : "Suspend account")}
                {modal.type === "delete" && "Delete account"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {modal.account.fullName} &middot; {modal.account.email}
            </p>

            {modal.type === "trade" && (
              <div className="mt-3 flex flex-col gap-2.5">
                <div className="grid gap-1.5">
                  <span className="text-xs font-semibold text-muted-foreground">Symbol</span>
                  <Select value={tradeSymbol} onValueChange={(value) => value && setTradeSymbol(value)}>
                    <SelectTrigger className="h-10 w-full justify-between rounded-md border border-border bg-background px-3 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_ASSETS.map((asset) => (
                        <SelectItem key={asset.symbol} value={asset.symbol}>
                          {asset.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <label className="text-xs font-semibold text-muted-foreground">
                  Direction
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTradeDirection("buy")}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                        tradeDirection === "buy"
                          ? "border-green-500 bg-green-500/10 text-green-500"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeDirection("sell")}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                        tradeDirection === "sell"
                          ? "border-red-500 bg-red-500/10 text-red-500"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      Sell
                    </button>
                  </div>
                </label>
                <label className="text-xs font-semibold text-muted-foreground">
                  Order type
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTradeOrderType("market");
                        setModalError(null);
                      }}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                        tradeOrderType === "market"
                          ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold-soft)]"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      Market
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTradeOrderType("limit");
                        setModalError(null);
                      }}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                        tradeOrderType === "limit"
                          ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold-soft)]"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      Limit
                    </button>
                  </div>
                </label>
                {tradeOrderType === "limit" ? (
                  <>
                    <label className="text-xs font-semibold text-muted-foreground">
                      Quantity
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={tradeQuantity}
                        onChange={(e) => setTradeQuantity(e.target.value)}
                        placeholder="e.g. 0.5"
                        className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                      />
                    </label>
                    <label className="text-xs font-semibold text-muted-foreground">
                      Limit price
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={tradeLimitPrice}
                        onChange={(e) => setTradeLimitPrice(e.target.value)}
                        placeholder="Price to execute at"
                        className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                      />
                    </label>
                    <p className="text-xs text-muted-foreground">
                      {Number(tradeQuantity) > 0 && Number(tradeLimitPrice) > 0
                        ? `Order value $${(Number(tradeQuantity) * Number(tradeLimitPrice)).toLocaleString(
                            "en-US",
                            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                          )}. Margin is held now and the order fills on its own when ${tradeSymbol} reaches this price.`
                        : "Margin is held when the order is placed and the fill happens automatically at this price."}
                    </p>
                  </>
                ) : (
                  <label className="text-xs font-semibold text-muted-foreground">
                    Amount (USD)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={tradeAmount}
                      onChange={(e) => setTradeAmount(e.target.value)}
                      placeholder="e.g. 100"
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                )}
              </div>
            )}

            {modal.type === "deposit" && (
              <div className="mt-3">
                <label className="text-xs font-semibold text-muted-foreground">
                  Amount (INR)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="e.g. 5000"
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
              </div>
            )}

            {modal.type === "suspend" && (
              <p className="mt-3 text-sm text-foreground">
                {modal.account.status === "suspended"
                  ? "This will reactivate the account and restore trading access."
                  : "This will suspend the account and block trading access. Continue?"}
              </p>
            )}

            {modal.type === "delete" && (
              <p className="mt-3 text-sm text-foreground">
                This permanently deletes the account along with its wallet, orders, payments,
                tickets, notifications and KYC documents. This cannot be undone.
              </p>
            )}

            {modalError && (
              <p className="mt-3 text-sm text-red-500 font-semibold" role="alert">
                {modalError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={closeModal} disabled={submitting}>
                Cancel
              </Button>
              {modal.type === "trade" && (
                <Button size="sm" onClick={submitTrade} disabled={submitting}>
                  {submitting
                    ? "Placing..."
                    : tradeOrderType === "limit"
                      ? "Place Limit Order"
                      : "Place Trade"}
                </Button>
              )}
              {modal.type === "deposit" && (
                <Button size="sm" onClick={submitDeposit} disabled={submitting}>
                  {submitting ? "Crediting..." : "Credit Deposit"}
                </Button>
              )}
              {modal.type === "suspend" && (
                <Button
                  size="sm"
                  onClick={confirmSuspend}
                  disabled={submitting}
                  className={
                    modal.account.status === "suspended"
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/20"
                      : ""
                  }
                  variant={modal.account.status === "suspended" ? "outline" : "destructive"}
                >
                  {submitting
                    ? "Please wait..."
                    : modal.account.status === "suspended"
                      ? "Confirm Reactivate"
                      : "Confirm Suspend"}
                </Button>
              )}
              {modal.type === "delete" && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={submitting}
                >
                  {submitting ? "Deleting..." : "Delete Permanently"}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
