import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function SettingsSubpage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="-mx-4 -mt-4 min-h-full bg-background px-4 py-5 md:-mx-6 md:-mt-6 md:px-6">
      <div className="mx-auto w-full max-w-lg">
        <Link
          href="/app/settings"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground"
        >
          <ArrowLeft size={16} />
          More info
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
