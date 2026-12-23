"use client";

import { useEffect, useState } from "react";
import { Headphones, Mail } from "lucide-react";
import { SettingsSubpage } from "@/components/settings-subpage";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

type Ticket = {
  _id: string;
  subject: string;
  message: string;
  status: "open" | "closed";
  replies: { author: "admin" | "user"; body: string }[];
  createdAt: string;
};

export default function SupportSettingsPage() {
  const { user } = useAuth();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/tickets")
      .then((res) => (res.ok ? res.json() : { tickets: [] }))
      .then((data) => setTickets(data.tickets || []));
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not open ticket.");
        return;
      }
      setTickets((prev) => [data.ticket, ...prev]);
      setSubject("");
      setMessage("");
    } catch {
      setError("Could not open ticket.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <SettingsSubpage title="Support" subtitle="Live Support">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[rgba(211,168,47,0.14)] text-[var(--gold-bright)]">
          <Headphones size={22} />
        </div>
        <h2 className="mt-4 text-lg font-extrabold">Open a ticket</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Funding, KYC, or order issues go to the desk from here.
        </p>
        <form className="mt-4 space-y-3" onSubmit={submit}>
          <input
            className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-[var(--gold-bright)]"
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
          <textarea
            className="min-h-24 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-[var(--gold-bright)]"
            placeholder="Describe the issue"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />
          {error ? (
            <p className="text-sm font-semibold text-red-500" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full" disabled={saving}>
            {saving ? "Sending…" : "Send ticket"}
          </Button>
        </form>
      </div>

      <a
        href="mailto:support@tradeindia.ltd"
        className="mt-3 flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4"
      >
        <Mail size={18} className="text-[var(--gold-bright)]" />
        <span>
          <span className="block text-sm font-bold">Email</span>
          <span className="text-xs text-muted-foreground">support@tradeindia.ltd</span>
        </span>
      </a>

      {tickets.length > 0 ? (
        <div className="mt-5 space-y-2">
          {tickets.map((ticket) => (
            <article key={ticket._id} className="rounded-2xl border border-border bg-card px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{ticket.subject}</p>
                <span className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                  {ticket.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{ticket.message}</p>
              {ticket.replies?.map((reply, index) => (
                <p key={index} className="mt-2 text-sm">
                  <span className="text-xs font-bold text-muted-foreground uppercase">
                    {reply.author === "admin" ? "Desk" : "You"}:{" "}
                  </span>
                  {reply.body}
                </p>
              ))}
            </article>
          ))}
        </div>
      ) : null}
    </SettingsSubpage>
  );
}
