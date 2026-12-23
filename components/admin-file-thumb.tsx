"use client";

import { useEffect, useState } from "react";

function isPdf(mimeType?: string | null) {
  return Boolean(mimeType && mimeType.toLowerCase().includes("pdf"));
}

export function AdminFileThumb({
  src,
  label,
  mimeType,
  knownPresent,
}: {
  src: string;
  label: string;
  mimeType?: string | null;
  knownPresent?: boolean;
}) {
  const [mode, setMode] = useState<"image" | "file" | "missing">(
    knownPresent === false ? "missing" : isPdf(mimeType) ? "file" : "image"
  );

  useEffect(() => {
    if (knownPresent === false) setMode("missing");
    else setMode(isPdf(mimeType) ? "file" : "image");
  }, [src, mimeType, knownPresent]);

  if (mode === "missing") {
    return <p className="mt-1 text-xs text-muted-foreground">Not uploaded</p>;
  }

  if (mode === "file") {
    return (
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="mt-1 inline-flex items-center rounded-md border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--gold-soft)]"
      >
        Open {label}
      </a>
    );
  }

  return (
    <a href={src} target="_blank" rel="noreferrer" className="mt-1 block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={label}
        className="h-24 w-24 rounded-lg border border-border object-cover bg-muted/30"
        onError={() => setMode(knownPresent === false ? "missing" : "file")}
      />
    </a>
  );
}

export function statusTone(status?: string) {
  if (status === "approved" || status === "active")
    return "bg-green-500/10 text-green-500 border border-green-500/30";
  if (status === "rejected" || status === "suspended")
    return "bg-red-500/10 text-red-500 border border-red-500/30";
  return "bg-amber-500/10 text-amber-500 border border-amber-500/30";
}
