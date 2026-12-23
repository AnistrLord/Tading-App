"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TicketUser = {
  _id: string;
  fullName?: string;
  email?: string;
  mobile?: string;
};

type TicketReply = {
  author: "admin" | "user";
  body: string;
  createdAt: string;
};

type AdminTicket = {
  _id: string;
  subject: string;
  message: string;
  status: "open" | "closed";
  replies: TicketReply[];
  createdAt: string;
  userId?: TicketUser;
};

export default function AdminTicketsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/tickets");
      if (!res.ok) {
        setError(res.status === 403 ? "Forbidden: admin access required." : "Failed to load tickets.");
        return;
      }
      const data = await res.json();
      setTickets(data.tickets || []);
    } catch {
      setError("Failed to load tickets.");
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

  const reply = async (id: string) => {
    const body = (drafts[id] || "").trim();
    if (!body) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tickets/${id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send reply.");
        return;
      }
      setTickets((prev) => prev.map((ticket) => (ticket._id === id ? data.ticket : ticket)));
      setDrafts((prev) => ({ ...prev, [id]: "" }));
    } catch {
      setError("Failed to send reply.");
    } finally {
      setBusyId(null);
    }
  };

  const closeTicket = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tickets/${id}/close`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to close ticket.");
        return;
      }
      setTickets((prev) => prev.map((ticket) => (ticket._id === id ? data.ticket : ticket)));
    } catch {
      setError("Failed to close ticket.");
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0d0d] text-white">
        <p className="text-sm text-gray-400">Verifying admin access...</p>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-2">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <UserRound size={18} className="text-[var(--gold)]" />
          Admin Ticket Panel
        </h1>

        {error ? (
          <p className="text-sm font-semibold text-red-500" role="alert">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            No client tickets yet.
          </p>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const open = ticket.status === "open";
              const client = ticket.userId;
              return (
                <article
                  key={ticket._id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-serif text-lg font-semibold tracking-tight">
                      {ticket.subject}
                    </h2>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-[0.14em] uppercase",
                        open
                          ? "bg-sky-500/12 text-sky-700 dark:text-sky-400"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {ticket.status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                      <UserRound size={13} className="text-sky-600" />
                      {client?.fullName || "Deleted user"}
                    </span>
                    <span className="hidden text-border sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail size={13} />
                      {client?.email || "—"}
                    </span>
                    <span className="hidden text-border sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={13} />
                      {client?.mobile || "—"}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed">{ticket.message}</p>

                  {ticket.replies.length > 0 ? (
                    <ol className="mt-4 space-y-2">
                      {ticket.replies.map((item, index) => (
                        <li
                          key={`${ticket._id}-${index}`}
                          className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm"
                        >
                          <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                            {item.author === "admin" ? "Desk" : "Client"}
                          </p>
                          <p className="mt-1">{item.body}</p>
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  {open ? (
                    <>
                      <textarea
                        className="mt-4 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-[var(--gold-bright)]"
                        placeholder="Reply to client..."
                        value={drafts[ticket._id] ?? ""}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [ticket._id]: e.target.value }))
                        }
                      />
                      <div className="mt-3 flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === ticket._id || !(drafts[ticket._id] || "").trim()}
                          onClick={() => void reply(ticket._id)}
                        >
                          Reply
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={busyId === ticket._id}
                          onClick={() => void closeTicket(ticket._id)}
                        >
                          Close
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Closed
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
