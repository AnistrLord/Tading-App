"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminFileThumb } from "@/components/admin-file-thumb";

type UserStatus = "pending" | "active" | "rejected" | "suspended";

interface ClientDoc {
  _id: string;
  email: string;
  mobile: string;
  fullName: string;
  gender?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  status?: UserStatus;
  marginLimit?: number;
}

type DocFlags = {
  aadhaarFront: boolean;
  aadhaarBack: boolean;
  panCard: boolean;
  selfie: boolean;
};

type FormState = {
  email: string;
  mobile: string;
  password: string;
  status: UserStatus;
  walletBalance: string;
  marginLimit: string;
  fullName: string;
  gender: string;
  dob: string;
  aadhaar: string;
  pan: string;
  address: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
};

const emptyForm: FormState = {
  email: "",
  mobile: "",
  password: "",
  status: "active",
  walletBalance: "0",
  marginLimit: "0",
  fullName: "",
  gender: "",
  dob: "",
  aadhaar: "",
  pan: "",
  address: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
};

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-[var(--gold-bright)]";
const labelClass = "block text-sm font-semibold text-foreground";

const DOC_FIELDS: { key: keyof DocFlags; field: string; label: string }[] = [
  { key: "aadhaarFront", field: "aadhaarFront", label: "Aadhaar Front" },
  { key: "aadhaarBack", field: "aadhaarBack", label: "Aadhaar Back" },
  { key: "panCard", field: "panCard", label: "PAN Card" },
  { key: "selfie", field: "selfie", label: "Selfie Photo" },
];

export default function AdminUserDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const userId = params.id;

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [documents, setDocuments] = useState<DocFlags>({
    aadhaarFront: false,
    aadhaarBack: false,
    panCard: false,
    selfie: false,
  });
  const [docVersion, setDocVersion] = useState(0);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [documentMimes, setDocumentMimes] = useState<Record<string, string | null>>({});

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    setNotFound(false);
    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (!res.ok) {
        setLoadError("Failed to load client.");
        return;
      }
      const data = await res.json();
      const u: ClientDoc = data.user;
      setForm({
        email: u.email || "",
        mobile: u.mobile || "",
        password: data.password || "",
        status: u.status || "active",
        walletBalance: String(data.walletBalance ?? 0),
        marginLimit: String(u.marginLimit ?? 0),
        fullName: u.fullName || "",
        gender: u.gender || "",
        dob: u.dob || "",
        aadhaar: u.aadhaar || "",
        pan: u.pan || "",
        address: u.address || "",
        bankName: u.bankName || "",
        accountNumber: u.accountNumber || "",
        ifsc: u.ifsc || "",
      });
      setDocuments(data.documents);
      setDocumentMimes(data.documentMimes || {});
      setDocVersion((v) => v + 1);
    } catch {
      setLoadError("Failed to load client.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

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

  const setField = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaveMessage(null);

    const walletBalanceNum = Number(form.walletBalance);
    const marginLimitNum = Number(form.marginLimit);
    if (Number.isNaN(walletBalanceNum) || Number.isNaN(marginLimitNum)) {
      setSaveError("Wallet balance and margin limit must be valid numbers.");
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        status: form.status,
        walletBalance: walletBalanceNum,
        marginLimit: marginLimitNum,
        fullName: form.fullName.trim(),
        gender: form.gender,
        dob: form.dob,
        aadhaar: form.aadhaar,
        pan: form.pan,
        address: form.address,
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        ifsc: form.ifsc,
      };
      if (form.password) body.password = form.password;

      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Failed to update client.");
        return;
      }

      const uploads = Object.entries(files).filter(([, file]) => file);
      for (const [field, file] of uploads) {
        if (!file) continue;
        const fd = new FormData();
        fd.append("file", file);
        const uploadRes = await fetch(
          `/api/admin/users/${userId}/document/${field}`,
          { method: "PUT", body: fd }
        );
        if (!uploadRes.ok) {
          setSaveError(`Client details saved, but failed to upload ${field}.`);
        }
      }

      setFiles({});
      await load();
      setSaveMessage("Client updated.");
    } catch {
      setSaveError("Failed to update client.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const label = form.fullName || form.email || "this client";
    if (
      !window.confirm(
        `Permanently delete ${label}? This removes the account, wallet, orders, payments, tickets, notifications and KYC documents. This cannot be undone.`
      )
    ) {
      return;
    }

    setSaveError(null);
    setSaveMessage(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || "Failed to delete client.");
        return;
      }
      router.replace("/admin");
    } catch {
      setSaveError("Failed to delete client.");
    } finally {
      setDeleting(false);
    }
  };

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

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-5 max-w-2xl mx-auto py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        </div>

        {loading ? (
          <Card className="border border-border p-8 text-center">
            <CardContent className="pt-6 text-muted-foreground">Loading client...</CardContent>
          </Card>
        ) : notFound ? (
          <Card className="border border-border p-8 text-center">
            <CardContent className="pt-6 text-muted-foreground">Client not found.</CardContent>
          </Card>
        ) : loadError ? (
          <Card className="border-red-500/20 bg-red-500/5 p-8 text-center">
            <CardContent className="pt-6 text-red-500 font-semibold">{loadError}</CardContent>
          </Card>
        ) : (
          <>
            <Card className="border border-border">
              <CardContent className="flex flex-col gap-4 p-5">
                <h2 className="text-lg font-bold text-foreground">Account Details</h2>

                <label>
                  <span className={labelClass}>Email *</span>
                  <input type="email" value={form.email} onChange={setField("email")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Mobile *</span>
                  <input type="text" value={form.mobile} onChange={setField("mobile")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Password</span>
                  <input
                    type="text"
                    value={form.password}
                    onChange={setField("password")}
                    placeholder="Not recorded yet — enter one to set it"
                    className={fieldClass}
                  />
                </label>
                <label>
                  <span className={labelClass}>Status</span>
                  <select value={form.status} onChange={setField("status")} className={fieldClass}>
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="rejected">Rejected</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </label>
              </CardContent>
            </Card>

            <Card className="border border-border">
              <CardContent className="flex flex-col gap-4 p-5">
                <h2 className="text-lg font-bold text-foreground">Wallet / Margin</h2>
                <label>
                  <span className={labelClass}>Wallet (₹)</span>
                  <input
                    type="number"
                    value={form.walletBalance}
                    onChange={setField("walletBalance")}
                    className={fieldClass}
                  />
                </label>
                <label>
                  <span className={labelClass}>Margin (₹)</span>
                  <input
                    type="number"
                    value={form.marginLimit}
                    onChange={setField("marginLimit")}
                    className={fieldClass}
                  />
                </label>
              </CardContent>
            </Card>

            <Card className="border border-border">
              <CardContent className="flex flex-col gap-4 p-5">
                <h2 className="text-lg font-bold text-foreground">Profile / KYC</h2>
                <label>
                  <span className={labelClass}>Full Name *</span>
                  <input type="text" value={form.fullName} onChange={setField("fullName")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Gender</span>
                  <select value={form.gender} onChange={setField("gender")} className={fieldClass}>
                    <option value="">—</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label>
                  <span className={labelClass}>DOB</span>
                  <input type="date" value={form.dob} onChange={setField("dob")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Aadhar</span>
                  <input type="text" value={form.aadhaar} onChange={setField("aadhaar")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>PAN</span>
                  <input type="text" value={form.pan} onChange={setField("pan")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Address</span>
                  <textarea
                    value={form.address}
                    onChange={setField("address")}
                    rows={3}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-[var(--gold-bright)]"
                  />
                </label>
              </CardContent>
            </Card>

            <Card className="border border-border">
              <CardContent className="flex flex-col gap-4 p-5">
                <h2 className="text-lg font-bold text-foreground">Bank Details</h2>
                <label>
                  <span className={labelClass}>Bank Name</span>
                  <input type="text" value={form.bankName} onChange={setField("bankName")} className={fieldClass} />
                </label>
                <label>
                  <span className={labelClass}>Account Number</span>
                  <input
                    type="text"
                    value={form.accountNumber}
                    onChange={setField("accountNumber")}
                    className={fieldClass}
                  />
                </label>
                <label>
                  <span className={labelClass}>IFSC Code</span>
                  <input type="text" value={form.ifsc} onChange={setField("ifsc")} className={fieldClass} />
                </label>
              </CardContent>
            </Card>

            <Card className="border border-border">
              <CardContent className="flex flex-col gap-4 p-5">
                <h2 className="text-lg font-bold text-foreground">KYC Documents (Optional)</h2>
                {DOC_FIELDS.map(({ key, field, label }) => (
                  <div key={field}>
                    <span className={labelClass}>{label}</span>
                    {documents[key] ? (
                      <AdminFileThumb
                        src={`/api/admin/users/${userId}/document/${field}?v=${docVersion}`}
                        label={label}
                        mimeType={documentMimes[field]}
                        knownPresent
                      />
                    ) : (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        No document uploaded.
                      </p>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        setFiles((f) => ({ ...f, [field]: e.target.files?.[0] || null }));
                      }}
                      className="mt-1.5 block w-full text-sm"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {saveError && (
              <p className="text-sm text-red-500 font-semibold" role="alert">
                {saveError}
              </p>
            )}
            {saveMessage && (
              <p className="text-sm text-green-500 font-semibold" role="status">
                {saveMessage}
              </p>
            )}

            <div className="flex gap-2 pb-6">
              <Button onClick={handleSave} disabled={saving || deleting}>
                {saving ? "Saving..." : "Update Client"}
              </Button>
              <Button variant="outline" onClick={() => router.back()} disabled={saving || deleting}>
                Back
              </Button>
              <Button
                variant="destructive"
                className="ml-auto"
                onClick={handleDelete}
                disabled={saving || deleting}
              >
                {deleting ? "Deleting..." : "Delete Client"}
              </Button>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
