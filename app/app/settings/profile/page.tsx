"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { SettingsSubpage } from "@/components/settings-subpage";
import { cn } from "@/lib/utils";

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right text-sm font-bold">{value || "—"}</span>
    </div>
  );
}

function initials(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

function ProfilePhoto({ fullName }: { fullName?: string }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div className="flex size-20 items-center justify-center rounded-full border border-border bg-muted text-xl font-bold text-muted-foreground">
        {initials(fullName)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/api/user/photo"
      alt="Your profile photo"
      className="size-20 rounded-full border border-border object-cover"
      onError={() => setMissing(true)}
    />
  );
}

export default function ProfileSettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  if (!user) return null;

  return (
    <SettingsSubpage title="Profile" subtitle="Your Profile Details">
      <div className="mb-5 flex items-center gap-4">
        <ProfilePhoto fullName={user.fullName} />
        <div>
          <p className="text-base font-bold text-foreground">{user.fullName}</p>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card px-4">
        <Row label="Name" value={user.fullName} />
        <Row label="Email" value={user.email} />
        <Row label="Mobile" value={user.mobile} />
        <Row label="Gender" value={user.gender} />
        <Row label="Married / Unmarried" value={user.maritalStatus} />
        <Row label="Monthly income" value={user.monthlyIncome} />
        <Row label="Occupation" value={user.employmentType} />
        <Row label="Pays tax" value={user.taxPayer} />
        <Row label="Date of birth" value={user.dob} />
        <Row label="Address" value={user.address} />
        <Row label="PAN" value={user.pan} />
        <Row label="Aadhaar" value={user.aadhaar} />
        <Row label="Bank" value={user.bankName} />
        <Row label="Account" value={user.accountNumber} />
        <Row label="IFSC" value={user.ifsc} />
      </div>

      <p className="mt-6 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Theme
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold",
            theme === "light"
              ? "border-[var(--gold-bright)] bg-[rgba(211,168,47,0.12)] text-foreground"
              : "border-border text-muted-foreground"
          )}
        >
          <Sun size={16} />
          Light
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold",
            theme === "dark"
              ? "border-[var(--gold-bright)] bg-[rgba(211,168,47,0.12)] text-foreground"
              : "border-border text-muted-foreground"
          )}
        >
          <Moon size={16} />
          Dark
        </button>
      </div>
    </SettingsSubpage>
  );
}
