"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";

type CompanyForm = {
  email: string;
  password: string;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  qrUrl: string;
};

const emptyCompany: CompanyForm = {
  email: "",
  password: "",
  accountHolderName: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
  upiId: "",
  qrUrl: "",
};

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-[var(--gold-bright)]";
const labelClass = "block text-sm font-semibold text-foreground";

export default function AdminAccountsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [company, setCompany] = useState<CompanyForm>(emptyCompany);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmAdminLogin, setConfirmAdminLogin] = useState(false);
  const [loading, setLoading] = useState(true);

  const isAdmin =
    user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  const load = useCallback(async () => {
    setSaveError(null);
    try {
      const res = await fetch("/api/admin/company-profile");
      if (!res.ok) {
        setSaveError(
          res.status === 403 ? "Forbidden: admin access required." : "Failed to load company profile."
        );
        return;
      }
      const profile = await res.json();
      setCompany({
        email: profile.email || "",
        password: profile.password || "",
        accountHolderName: profile.accountHolderName || "",
        bankName: profile.bankName || "",
        accountNumber: profile.accountNumber || "",
        ifsc: profile.ifsc || "",
        upiId: profile.upiId || "",
        qrUrl: profile.qrUrl || "",
      });
      setQrPreview(profile.qrUrl || "");
    } catch {
      setSaveError("Failed to load company profile.");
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

  const saveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    if (!confirmAdminLogin) {
      setSaveError("Confirm that this email and password should be used for admin login.");
      return;
    }
    setSaving(true);
    try {
      const body = new FormData();
      body.set("email", company.email);
      body.set("password", company.password);
      body.set("accountHolderName", company.accountHolderName);
      body.set("bankName", company.bankName);
      body.set("accountNumber", company.accountNumber);
      body.set("ifsc", company.ifsc);
      body.set("upiId", company.upiId);
      if (qrFile) body.set("qr", qrFile);

      const res = await fetch("/api/admin/company-profile", {
        method: "PUT",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Failed to update profile.");
        return;
      }
      setCompany((prev) => ({ ...prev, ...data }));
      setQrPreview(data.qrUrl || qrPreview);
      setQrFile(null);
      setSaveMessage("Company profile updated. Use this email and password to sign in as admin.");
    } catch {
      setSaveError("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 py-2">
        <Link
          href="/admin"
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Admin
        </Link>

        {loading ? (
          <p className="py-8 text-sm text-muted-foreground">Loading company profile...</p>
        ) : (
          <form onSubmit={saveCompany} className="space-y-4">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <Landmark size={20} className="text-[var(--gold)]" />
              Company Profile
            </h1>
            <p className="text-sm text-muted-foreground">
              The email and password below are the admin login for this site. Sign in at the
              client login page with these credentials to open the admin panel.
            </p>

            <label className={labelClass}>
              Email
              <input
                type="email"
                value={company.email}
                onChange={(e) => setCompany((prev) => ({ ...prev, email: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              Password
              <input
                type="text"
                autoComplete="off"
                value={company.password}
                onChange={(e) => setCompany((prev) => ({ ...prev, password: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              Account Holder Name
              <input
                type="text"
                value={company.accountHolderName}
                onChange={(e) =>
                  setCompany((prev) => ({ ...prev, accountHolderName: e.target.value }))
                }
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              Bank Name
              <input
                type="text"
                value={company.bankName}
                onChange={(e) => setCompany((prev) => ({ ...prev, bankName: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              Account Number
              <input
                type="text"
                inputMode="numeric"
                value={company.accountNumber}
                onChange={(e) => setCompany((prev) => ({ ...prev, accountNumber: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              IFSC Code
              <input
                type="text"
                value={company.ifsc}
                onChange={(e) => setCompany((prev) => ({ ...prev, ifsc: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className={labelClass}>
              UPI ID
              <input
                type="text"
                value={company.upiId}
                onChange={(e) => setCompany((prev) => ({ ...prev, upiId: e.target.value }))}
                className={fieldClass}
              />
            </label>

            <div>
              <p className={labelClass}>QR Code</p>
              {qrPreview ? (
                <div className="mt-2 w-fit rounded-xl border border-border bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrPreview} alt="Deposit QR code" className="h-40 w-40 object-contain" />
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No QR uploaded yet.</p>
              )}
              <input
                className="mt-3 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-muted file:px-3 file:py-1.5"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setQrFile(file);
                  if (file) setQrPreview(URL.createObjectURL(file));
                }}
              />
            </div>

            {saveError ? (
              <p className="text-sm font-semibold text-red-500" role="alert">
                {saveError}
              </p>
            ) : null}
            {saveMessage ? (
              <p className="text-sm font-semibold text-emerald-600">{saveMessage}</p>
            ) : null}

            <label className="flex items-start gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="mt-1"
                checked={confirmAdminLogin}
                onChange={(e) => setConfirmAdminLogin(e.target.checked)}
              />
              <span>
                Use this email and password for admin login. Anyone with these credentials can
                sign in and manage the site.
              </span>
            </label>

            <Button type="submit" className="h-12 w-full" disabled={saving}>
              {saving ? "Updating…" : "Update Profile"}
            </Button>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
