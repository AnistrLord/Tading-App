"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminFileThumb } from "@/components/admin-file-thumb";

type InactiveUser = {
  _id: string;
  fullName: string;
  email: string;
  mobile?: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt?: string;
  status?: "pending" | "active" | "rejected" | "suspended";
  documents?: {
    aadhaarFront?: string | null;
    aadhaarBack?: string | null;
    panCard?: string | null;
    selfie?: string | null;
  };
};

const DOCUMENTS: { key: string; label: string }[] = [
  { key: "aadhaarFront", label: "Aadhaar Front" },
  { key: "aadhaarBack", label: "Aadhaar Back" },
  { key: "panCard", label: "PAN Card" },
  { key: "selfie", label: "Selfie" },
];

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm text-foreground break-words">{value?.trim() || "—"}</p>
    </div>
  );
}

function DocumentThumb({
  userId,
  docKey,
  label,
  mimeType,
}: {
  userId: string;
  docKey: string;
  label: string;
  mimeType?: string | null;
}) {
  const src = `/api/admin/users/${userId}/document/${docKey}`;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <AdminFileThumb
        src={src}
        label={label}
        mimeType={mimeType}
        knownPresent={Boolean(mimeType)}
      />
    </div>
  );
}

export default function InactiveAccountsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [accounts, setAccounts] = useState<InactiveUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/users?status=pending,suspended");
      if (!res.ok) {
        setError(
          res.status === 403 ? "Forbidden: admin access required." : "Failed to load inactive accounts."
        );
        return;
      }
      const data = await res.json();
      setAccounts(data.users || []);
    } catch {
      setError("Failed to load inactive accounts.");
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

  const review = async (id: string, status: "active" | "rejected") => {
    setActionError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update account.");
        return;
      }
      setAccounts((prev) => prev.filter((item) => item._id !== id));
    } catch {
      setActionError("Failed to update account.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 py-2">
        <Link
          href="/admin"
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Admin
        </Link>

        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <UserCheck size={20} className="text-[var(--gold)]" />
          Inactive Accounts
        </h1>
        <p className="text-sm text-muted-foreground">
          New signups stay pending until you approve them, and suspended accounts land here too.
          Review the full application details and uploaded documents below.
        </p>

        {actionError ? (
          <p className="text-sm font-semibold text-red-500" role="alert">
            {actionError}
          </p>
        ) : null}

        {error ? (
          <Card className="border-red-500/20 bg-red-500/5 text-center p-8">
            <CardContent className="pt-6">
              <p className="text-red-500 font-semibold">{error}</p>
            </CardContent>
          </Card>
        ) : loading ? (
          <p className="py-8 text-sm text-muted-foreground">Loading inactive accounts...</p>
        ) : accounts.length === 0 ? (
          <Card className="border border-border">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No inactive accounts waiting for review.
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {accounts.map((acc) => (
              <Card key={acc._id} className="border border-border">
                <CardContent className="flex flex-col gap-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-lg font-bold text-foreground">{acc.fullName}</p>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                            acc.status === "suspended"
                              ? "border-red-500/30 bg-red-500/10 text-red-500"
                              : "border-[var(--gold-bright)]/35 bg-[var(--gold)]/10 text-[var(--gold-soft)]"
                          }`}
                        >
                          {acc.status === "suspended" ? "Suspended" : "Pending"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{acc.email}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Applied{" "}
                        {acc.createdAt ? new Date(acc.createdAt).toLocaleString() : "—"}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {acc.status === "suspended" ? (
                        <Button
                          size="sm"
                          disabled={busyId === acc._id}
                          onClick={() => void review(acc._id, "active")}
                        >
                          Reactivate
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            disabled={busyId === acc._id}
                            onClick={() => void review(acc._id, "active")}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busyId === acc._id}
                            onClick={() => void review(acc._id, "rejected")}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    <Detail label="Mobile" value={acc.mobile} />
                    <Detail label="Gender" value={acc.gender} />
                    <Detail label="Marital status" value={acc.maritalStatus} />
                    <Detail label="Date of birth" value={acc.dob} />
                    <Detail label="Monthly income" value={acc.monthlyIncome} />
                    <Detail label="Occupation" value={acc.employmentType} />
                    <Detail label="Tax payer" value={acc.taxPayer} />
                    <Detail label="Aadhaar" value={acc.aadhaar} />
                    <Detail label="PAN" value={acc.pan} />
                    <Detail label="Bank name" value={acc.bankName} />
                    <Detail label="Account number" value={acc.accountNumber} />
                    <Detail label="IFSC" value={acc.ifsc} />
                    <div className="sm:col-span-2 md:col-span-3">
                      <Detail label="Address" value={acc.address} />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Uploaded Documents
                    </p>
                    <div className="flex flex-wrap gap-4">
                      {DOCUMENTS.map((doc) => (
                        <DocumentThumb
                          key={doc.key}
                          userId={acc._id}
                          docKey={doc.key}
                          label={doc.label}
                          mimeType={acc.documents?.[doc.key as keyof NonNullable<InactiveUser["documents"]>]}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
