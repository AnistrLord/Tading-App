"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Copy, Download, QrCode, Smartphone } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  formatInr,
  methodLabel,
  upiPayUri,
  type DepositMethod,
} from "@/lib/fund";
import { cn } from "@/lib/utils";
import { PHOTO_ACCEPT, PHOTO_MIME_TYPES, validateImageFile } from "@/lib/image-file";

type PayConfig = {
  upiId: string;
  upiName: string;
  qrUrl: string;
  bank: {
    accountName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
  };
};

const METHODS: {
  id: DepositMethod;
  label: string;
  hint: string;
  icon: typeof Smartphone;
}[] = [
  { id: "upi", label: "UPI", hint: "Pay to UPI ID", icon: Smartphone },
  { id: "scanner", label: "Scanner", hint: "Scan QR and pay", icon: QrCode },
  { id: "bank", label: "Bank Deposit", hint: "NEFT / IMPS / RTGS", icon: Building2 },
];

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // The Android WebView can reject the async clipboard API; fall through.
  }
  try {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
}

function qrSrc(config: PayConfig | null, amount: number) {
  if (config?.qrUrl?.startsWith("/api/wallet/deposit-qr")) return config.qrUrl;
  if (!config?.upiId) return config?.qrUrl || "/upi-qr.svg";
  const data = encodeURIComponent(upiPayUri(config.upiId, config.upiName, amount));
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${data}`;
}

export default function AddFundPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [config, setConfig] = useState<PayConfig | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<DepositMethod | null>(null);
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/wallet/upi-config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setConfig(data);
      });
  }, [user]);

  const parsedAmount = Number(amount);
  const ready = Number.isFinite(parsedAmount) && parsedAmount > 0 && Boolean(method);

  const openConfirm = () => {
    setError(null);
    if (!ready || !method) {
      setError("Enter an amount and choose a payment method.");
      return;
    }
    setStep("confirm");
  };

  const copyUpi = async () => {
    if (!config?.upiId) return;
    if (await copyText(config.upiId)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } else {
      setError("Could not copy UPI ID");
    }
  };

  const downloadQr = useCallback(async () => {
    try {
      const res = await fetch(qrSrc(config, parsedAmount));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "globlefx-deposit-qr.png";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not download QR");
    }
  }, [config, parsedAmount]);

  const submit = async () => {
    if (!method || !ready) return;
    if (!screenshot) {
      setError("Upload a screenshot of your payment before submitting.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("amount", String(parsedAmount));
      body.append("method", method);
      body.append("screenshot", screenshot);

      const res = await fetch("/api/payments/deposit", {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Deposit request failed.");
        return;
      }
      router.push("/app/fund/history?type=deposit");
    } catch {
      setError("Server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="-mx-4 -mt-4 flex min-h-full items-start justify-center bg-background px-4 py-6 md:-mx-6 md:-mt-6 md:items-center">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-5 shadow-xl md:p-6">
        {step === "form" ? (
          <>
            <h1 className="text-2xl font-bold">Add Fund</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter an amount and choose how you will pay.
            </p>

            <label className="mt-5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Amount (INR)
            </label>
            <input
              className="mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-lg font-semibold tabular-nums outline-none focus:border-[var(--gold-bright)]"
              type="number"
              min="1"
              step="0.01"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <p className="mt-5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Payment method
            </p>
            <div className="mt-2 grid gap-2">
              {METHODS.map((item) => {
                const Icon = item.icon;
                const active = method === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border px-4 py-3 text-left",
                      active
                        ? "border-[var(--gold-bright)] bg-[rgba(211,168,47,0.12)]"
                        : "border-border bg-background"
                    )}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border">
                      <Icon size={16} />
                    </span>
                    <span>
                      <span className="block text-sm font-bold">{item.label}</span>
                      <span className="block text-xs text-muted-foreground">{item.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {error ? (
              <p className="mt-3 text-sm font-semibold text-[#e11d48]">{error}</p>
            ) : null}

            <button
              type="button"
              onClick={openConfirm}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => router.push("/app/fund")}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-full border border-border text-sm font-semibold"
            >
              Cancel
            </button>
          </>
        ) : method ? (
          <ConfirmDeposit
            amount={parsedAmount}
            method={method}
            config={config}
            copied={copied}
            loading={loading}
            error={error}
            screenshotPreview={screenshotPreview}
            onSelectScreenshot={(file) => {
              if (!file) return;
              try {
                validateImageFile(file, PHOTO_MIME_TYPES, "Screenshot");
                setError(null);
                setScreenshot(file);
                setScreenshotPreview((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return URL.createObjectURL(file);
                });
              } catch (err) {
                setError(err instanceof Error ? err.message : "Invalid screenshot");
              }
            }}
            onCopyUpi={() => void copyUpi()}
            onDownloadQr={() => void downloadQr()}
            onSubmit={() => void submit()}
            onCancel={() => {
              setStep("form");
              setError(null);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function ConfirmDeposit({
  amount,
  method,
  config,
  copied,
  loading,
  error,
  screenshotPreview,
  onSelectScreenshot,
  onCopyUpi,
  onDownloadQr,
  onSubmit,
  onCancel,
}: {
  amount: number;
  method: DepositMethod;
  config: PayConfig | null;
  copied: boolean;
  loading: boolean;
  error: string | null;
  screenshotPreview: string | null;
  onSelectScreenshot: (file: File | null) => void;
  onCopyUpi: () => void;
  onDownloadQr: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const qr = qrSrc(config, amount);
  const showCancel = method === "upi" || method === "bank";

  return (
    <>
      <h1 className="text-2xl font-bold">Confirm Deposit</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Please complete payment using details below
      </p>

      <div className="mt-5 space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Amount</span>
          <span className="font-bold text-[var(--gold-bright)]">
            {formatInr(amount).replace("₹", "₹ ")}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Method</span>
          <span className="font-bold text-[var(--gold-bright)]">{methodLabel(method)}</span>
        </div>
      </div>

      {method === "upi" ? (
        <div className="mt-5 rounded-2xl border border-border bg-muted/30 px-4 py-6 text-center">
          <p className="break-all text-lg font-bold">{config?.upiId || "UPI ID unavailable"}</p>
          <p className="mt-1 text-xs text-muted-foreground">Send exact amount via UPI</p>
          <button
            type="button"
            onClick={onCopyUpi}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-xs font-semibold"
          >
            <Copy size={14} />
            {copied ? "Copied" : "Copy UPI"}
          </button>
        </div>
      ) : null}

      {method === "scanner" ? (
        <div className="mt-5 rounded-2xl border border-border bg-muted/30 px-4 py-5 text-center">
          <div className="mx-auto w-fit rounded-xl bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Deposit QR code" className="h-48 w-48 object-contain" />
            <p className="mt-1 text-[11px] font-medium text-black">{config?.upiId}</p>
          </div>
          <p className="mt-3 text-sm font-bold">Scan & Pay</p>
          <p className="text-xs text-muted-foreground">Scan QR with any UPI app</p>
          <button
            type="button"
            onClick={onDownloadQr}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-xs font-semibold"
          >
            <Download size={14} />
            Download QR
          </button>
        </div>
      ) : null}

      {method === "bank" ? (
        <div className="mt-5 rounded-2xl border border-border bg-muted/30 px-5 py-5 text-center">
          <p className="text-lg font-bold">{config?.bank.accountName}</p>
          <p className="mt-3 text-sm">
            <span className="text-muted-foreground">A/C </span>
            <span className="font-semibold tabular-nums">{config?.bank.accountNumber}</span>
          </p>
          <p className="mt-1 text-sm">
            <span className="text-muted-foreground">IFSC </span>
            <span className="font-semibold">{config?.bank.ifsc}</span>
          </p>
          <p className="mt-1 text-sm">
            <span className="text-muted-foreground">Bank </span>
            <span className="font-semibold">{config?.bank.bankName}</span>
          </p>
        </div>
      ) : null}

      <div className="mt-5">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Payment screenshot
        </p>
        <label className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center">
          {screenshotPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={screenshotPreview} alt="Payment screenshot preview" className="h-32 w-32 rounded-lg object-cover" />
          ) : (
            <span className="text-xs text-muted-foreground">
              Upload a screenshot of your payment receipt
            </span>
          )}
          <span className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold">
            {screenshotPreview ? "Change screenshot" : "Choose screenshot"}
          </span>
          <input
            type="file"
            accept={PHOTO_ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              e.target.value = "";
              onSelectScreenshot(file);
            }}
          />
        </label>
      </div>

      {error ? <p className="mt-3 text-sm font-semibold text-[#e11d48]">{error}</p> : null}

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-sm font-bold text-white disabled:opacity-60"
      >
        {loading ? "Submitting..." : "Submit Deposit"}
      </button>
      {showCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="mt-2 flex h-12 w-full items-center justify-center rounded-full border border-border text-sm font-semibold"
        >
          Cancel
        </button>
      ) : (
        <button
          type="button"
          onClick={onCancel}
          className="mt-2 flex h-10 w-full items-center justify-center text-sm font-semibold text-muted-foreground"
        >
          Back
        </button>
      )}
    </>
  );
}
