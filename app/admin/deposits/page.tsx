"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, X, Wallet } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { AdminFileThumb, statusTone } from "@/components/admin-file-thumb";

interface DepositRequest {
  _id: string;
  amount: number;
  utr?: string;
  hasScreenshot?: boolean;
  payoutMethod?: string;
  payoutDetails?: string;
  status?: "pending" | "approved" | "rejected";
  adminhide?: boolean;
  screenshotMimeType?: string;
  createdAt: string;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
    mobile?: string;
  };
}

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminDepositsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [requests, setRequests] = useState<DepositRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DepositRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmHide, setConfirmHide] = useState(false);
  const [hideError, setHideError] = useState<string | null>(null);
  const selectionHoldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectionHoldStart = useRef<{ x: number; y: number } | null>(null);
  const suppressNextRowClick = useRef(false);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/payments?type=deposit");
      if (!res.ok) {
        setError(res.status === 403 ? "Forbidden: admin access required." : "Failed to load deposits.");
        return;
      }
      const data = await res.json();
      const deposits = (data.payments || []).filter(
        (p: { type: string; adminhide?: boolean }) =>
          p.type === "deposit" && p.adminhide !== true
      );
      setRequests(deposits);
    } catch {
      setError("Failed to load deposits.");
    } finally {
      setLoading(false);
    }
  }, []);

  const clearSelectionHold = useCallback(() => {
    if (selectionHoldTimer.current !== null) {
      clearTimeout(selectionHoldTimer.current);
      selectionHoldTimer.current = null;
    }
    selectionHoldStart.current = null;
  }, []);

  const enterSelection = (request: DepositRequest) => {
    setSelectionMode(true);
    setSelectedIds((current) =>
      current.includes(request._id) ? current : [...current, request._id]
    );
    setHideError(null);
  };

  const startSelectionHold = (
    event: PointerEvent<HTMLTableRowElement>,
    request: DepositRequest
  ) => {
    if (
      event.target instanceof Element &&
      event.target.closest("button, a, input, textarea, select")
    ) {
      return;
    }
    if (
      selectionMode ||
      event.button !== 0 ||
      !["mouse", "touch", "pen"].includes(event.pointerType)
    ) {
      return;
    }
    clearSelectionHold();
    selectionHoldStart.current = { x: event.clientX, y: event.clientY };
    selectionHoldTimer.current = setTimeout(() => {
      selectionHoldTimer.current = null;
      selectionHoldStart.current = null;
      suppressNextRowClick.current = true;
      suppressClickTimer.current = setTimeout(() => {
        suppressNextRowClick.current = false;
        suppressClickTimer.current = null;
      }, 1000);
      enterSelection(request);
    }, 550);
  };

  const moveSelectionHold = (event: PointerEvent<HTMLTableRowElement>) => {
    const start = selectionHoldStart.current;
    if (
      start &&
      (Math.abs(event.clientX - start.x) > 10 ||
        Math.abs(event.clientY - start.y) > 10)
    ) {
      clearSelectionHold();
    }
  };

  const handleRowClick = (
    event: MouseEvent<HTMLTableRowElement>,
    request: DepositRequest
  ) => {
    if (suppressNextRowClick.current) {
      suppressNextRowClick.current = false;
      if (suppressClickTimer.current !== null) {
        clearTimeout(suppressClickTimer.current);
        suppressClickTimer.current = null;
      }
      return;
    }
    if (!selectionMode) return;
    if (
      event.target instanceof Element &&
      event.target.closest("button, a, input, textarea, select")
    ) {
      return;
    }
    if (selectedIds.includes(request._id)) {
      const next = selectedIds.filter((id) => id !== request._id);
      setSelectedIds(next);
      if (next.length === 0) {
        setSelectionMode(false);
        setConfirmHide(false);
        setHideError(null);
      }
      return;
    }
    setSelectedIds((current) =>
      current.includes(request._id) ? current : [...current, request._id]
    );
  };

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
    setConfirmHide(false);
    setHideError(null);
    suppressNextRowClick.current = false;
    if (suppressClickTimer.current !== null) {
      clearTimeout(suppressClickTimer.current);
      suppressClickTimer.current = null;
    }
  };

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

  useEffect(() => {
    if (!confirmHide && !selectionMode) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busyId !== null) return;
      if (confirmHide) {
        setConfirmHide(false);
        setHideError(null);
      } else {
        exitSelection();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [confirmHide, selectionMode, busyId]);

  useEffect(
    () => () => {
      clearSelectionHold();
      if (suppressClickTimer.current !== null) {
        clearTimeout(suppressClickTimer.current);
      }
    },
    [clearSelectionHold]
  );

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

  const deleteScreenshot = async (id: string) => {
    if (!window.confirm("Delete this screenshot permanently? This cannot be undone.")) return;
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}/screenshot`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.error || "Failed to delete screenshot.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r._id === id ? { ...r, hasScreenshot: false } : r))
      );
    } catch {
      setActionError("Failed to delete screenshot.");
    } finally {
      setBusyId(null);
    }
  };

  const hideDeposit = async () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setHideError(null);
    setBusyId("hiding-deposits");
    try {
      const res = await fetch("/api/admin/payments/hide-deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHideError(data.error || "Failed to hide deposit requests.");
        return;
      }
      setRequests((prev) => prev.filter((request) => !ids.includes(request._id)));
      setConfirmHide(false);
      setSelectionMode(false);
      setSelectedIds([]);
    } catch {
      setHideError("Failed to hide deposit requests.");
    } finally {
      setBusyId(null);
    }
  };

  const approve = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update deposit.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: "approved" } : r))
      );
    } catch {
      setActionError("Failed to update deposit.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setRejectError("Enter a reason for the client.");
      return;
    }
    setRejectError(null);
    setBusyId(rejectTarget._id);
    try {
      const res = await fetch(`/api/admin/payments/${rejectTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected", adminNote: rejectReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRejectError(data.error || "Failed to reject deposit.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) =>
          r._id === rejectTarget._id ? { ...r, status: "rejected" } : r
        )
      );
      setRejectTarget(null);
      setRejectReason("");
    } catch {
      setRejectError("Failed to reject deposit.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-5 max-w-6xl mx-auto py-2">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground w-fit"
        >
          <ArrowLeft size={14} />
          Admin
        </Link>

        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Wallet size={20} className="text-[var(--gold)]" />
          Deposit Requests
        </h1>

        {selectionMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--gold-bright)]/30 bg-[var(--gold-bright)]/10 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--gold-bright)] px-1.5 text-xs font-bold text-[#16120a]">
                {selectedIds.length}
              </span>
              {selectedIds.length === 1 ? "request selected" : "requests selected"}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exitSelection}
                disabled={busyId !== null}
                aria-label="Exit selection mode"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <X size={17} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setHideError(null);
                  setConfirmHide(true);
                }}
                disabled={selectedIds.length === 0 || busyId !== null}
                className="rounded-md bg-[var(--gold-bright)] px-3.5 py-2 text-sm font-semibold text-[#16120a] transition hover:bg-[var(--gold-soft)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hide selected
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <p className="text-sm text-red-500 font-semibold" role="alert">
            {actionError}
          </p>
        )}

        {error ? (
          <Card className="border-red-500/20 bg-red-500/5 text-center p-8">
            <CardContent className="pt-6">
              <p className="text-red-500 font-semibold">{error}</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-muted/30 text-muted-foreground text-xs font-semibold uppercase">
                    <th className="px-4 py-2.5 whitespace-nowrap">Client</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Amount</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Method</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Proof</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Date</th>
                    <th className="px-4 py-2.5 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        Loading deposits...
                      </td>
                    </tr>
                  ) : requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        No deposit requests.
                      </td>
                    </tr>
                  ) : (
                    requests
                      .slice()
                      .sort((a, b) => {
                        const ap = a.status === "pending" || !a.status ? 0 : 1;
                        const bp = b.status === "pending" || !b.status ? 0 : 1;
                        return ap - bp;
                      })
                      .map((r) => (
                      <tr
                        key={r._id}
                        aria-selected={selectedIds.includes(r._id)}
                        className={`${selectionMode ? "cursor-pointer" : "cursor-context-menu"} select-none transition-colors ${
                          selectedIds.includes(r._id)
                            ? "bg-[var(--gold-bright)]/10 hover:bg-[var(--gold-bright)]/15"
                            : "hover:bg-muted/10"
                        }`}
                        onClick={(event) => handleRowClick(event, r)}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          clearSelectionHold();
                          enterSelection(r);
                        }}
                        onPointerDown={(event) => startSelectionHold(event, r)}
                        onPointerMove={moveSelectionHold}
                        onPointerUp={clearSelectionHold}
                        onPointerCancel={clearSelectionHold}
                        onPointerLeave={clearSelectionHold}
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {selectionMode && (
                              <span
                                aria-hidden="true"
                                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                                  selectedIds.includes(r._id)
                                    ? "border-[var(--gold-bright)] bg-[var(--gold-bright)] text-[#16120a]"
                                    : "border-border bg-background text-transparent"
                                }`}
                              >
                                <Check size={13} strokeWidth={3} />
                              </span>
                            )}
                            <span className="flex min-w-0 flex-col">
                              <span className="font-semibold text-foreground">
                                {r.userId?.fullName || "Unknown"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {r.userId?.email || "N/A"}
                                {r.userId?.mobile ? ` · ${r.userId.mobile}` : ""}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-foreground whitespace-nowrap">
                          {formatInr(r.amount)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          <span className="block font-semibold text-foreground">
                            {r.payoutDetails || r.payoutMethod?.toUpperCase() || "—"}
                          </span>
                          {r.utr ? <span className="block">UTR: {r.utr}</span> : null}
                        </td>
                        <td className="px-4 py-2.5">
                          {r.hasScreenshot ? (
                            <>
                            <AdminFileThumb
                              src={`/api/admin/payments/${r._id}/screenshot`}
                              label="screenshot"
                              mimeType={r.screenshotMimeType}
                              knownPresent
                            />
                            <button
                              type="button"
                              onClick={() => void deleteScreenshot(r._id)}
                              disabled={busyId === r._id}
                              className="mt-1.5 block text-xs font-semibold text-red-500 hover:underline disabled:opacity-50"
                            >
                              Delete
                            </button>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground/70">No screenshot</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold capitalize ${statusTone(
                              r.status
                            )}`}
                          >
                            {r.status || "pending"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5">
                          {r.status === "pending" || !r.status ? (
                          <div className="flex flex-nowrap justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === r._id}
                              onClick={() => void approve(r._id)}
                              className="whitespace-nowrap shrink-0 rounded-md border border-green-500/30 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-500 transition hover:bg-green-500/20 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === r._id}
                              onClick={() => {
                                setActionError(null);
                                setRejectError(null);
                                setRejectReason("");
                                setRejectTarget(r);
                              }}
                              className="whitespace-nowrap shrink-0 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-500/20 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {rejectTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setRejectTarget(null)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-semibold text-foreground">Reject deposit</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {rejectTarget.userId?.fullName || "Unknown"} &middot; {formatInr(rejectTarget.amount)}
              </p>
              <label className="mt-3 block text-xs font-semibold text-muted-foreground">
                Reason (shown to the client)
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="e.g. Screenshot does not match the amount"
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              {rejectError && (
                <p className="mt-2 text-sm font-semibold text-red-500" role="alert">
                  {rejectError}
                </p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  disabled={busyId === rejectTarget._id}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmReject()}
                  disabled={busyId === rejectTarget._id}
                  className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-500 disabled:opacity-50"
                >
                  {busyId === rejectTarget._id ? "Rejecting..." : "Confirm Reject"}
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmHide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => {
              if (busyId === null) {
                setConfirmHide(false);
                setHideError(null);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="hide-deposit-title"
              aria-describedby="hide-deposit-description"
              className="w-full max-w-sm rounded-xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="hide-deposit-title" className="text-base font-semibold">
                Permanently hide{" "}
                {selectedIds.length === 1 ? "deposit request?" : "deposit requests?"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedIds.length}{" "}
                {selectedIds.length === 1 ? "request is" : "requests are"} selected
              </p>
              <p
                id="hide-deposit-description"
                className="mt-3 text-sm leading-relaxed text-muted-foreground"
              >
                This removes it from the admin deposits list only. It will not
                delete the record or change anything the client can see.
              </p>
              {hideError && (
                <p className="mt-3 text-sm font-semibold text-red-500" role="alert">
                  {hideError}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (busyId !== null) return;
                    setConfirmHide(false);
                    setHideError(null);
                  }}
                  disabled={busyId !== null}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void hideDeposit()}
                  disabled={busyId !== null || selectedIds.length === 0}
                  className="rounded-md bg-[var(--gold-bright)] px-3 py-1.5 text-sm font-semibold text-[#16120a] transition hover:bg-[var(--gold-soft)] disabled:opacity-50"
                >
                  {busyId === "hiding-deposits"
                    ? "Hiding..."
                    : `Hide ${selectedIds.length}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
