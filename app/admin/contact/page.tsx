"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, MessageSquare, Phone, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ContactMessage = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  status: "new" | "read";
  createdAt: string;
};

export default function AdminContactPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/contact");
      if (!res.ok) {
        setError(res.status === 403 ? "Forbidden: admin access required." : "Failed to load messages.");
        return;
      }
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setError("Failed to load messages.");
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

  const markRead = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/contact/${id}/read`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update message.");
        return;
      }
      setMessages((prev) => prev.map((m) => (m._id === id ? data.message : m)));
    } catch {
      setError("Failed to update message.");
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
          <MessageSquare size={18} className="text-[var(--gold)]" />
          Contact Messages
        </h1>

        {error ? (
          <p className="text-sm font-semibold text-red-500" role="alert">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            No messages from the contact form yet.
          </p>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const isNew = msg.status === "new";
              return (
                <article
                  key={msg._id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-serif text-lg font-semibold tracking-tight">
                      {msg.topic}
                    </h2>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-[0.14em] uppercase",
                        isNew
                          ? "bg-sky-500/12 text-sky-700 dark:text-sky-400"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {msg.status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                      <UserRound size={13} className="text-sky-600" />
                      {msg.name}
                    </span>
                    <span className="hidden text-border sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail size={13} />
                      {msg.email}
                    </span>
                    <span className="hidden text-border sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={13} />
                      {msg.phone || "—"}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed">{msg.message}</p>

                  <p className="mt-3 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {new Date(msg.createdAt).toLocaleString()}
                  </p>

                  {isNew ? (
                    <div className="mt-3 flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === msg._id}
                        onClick={() => void markRead(msg._id)}
                      >
                        Mark as read
                      </Button>
                      <a
                        href={`mailto:${msg.email}`}
                        className="inline-flex items-center rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                      >
                        Reply by email
                      </a>
                    </div>
                  ) : (
                    <a
                      href={`mailto:${msg.email}`}
                      className="mt-3 inline-flex items-center rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                    >
                      Reply by email
                    </a>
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
