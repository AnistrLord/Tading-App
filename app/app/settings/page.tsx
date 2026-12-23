"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  Headphones,
  LogOut,
  Shield,
  ScrollText,
  Receipt,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatUsdFromInr } from "@/lib/fund";
import { TRADE_CHARGE_INR } from "@/lib/trade-fees";

const items = [
  {
    href: "/app/settings/profile",
    title: "Profile",
    subtitle: "Your Profile Details",
    icon: UserRound,
  },
  {
    href: "/app/settings/orders",
    title: "Order History",
    subtitle: "Download Order History",
    icon: BriefcaseBusiness,
  },
  {
    href: "/app/settings/support",
    title: "Support",
    subtitle: "Live Support",
    icon: Headphones,
  },
  {
    href: "/app/settings/about",
    title: "About Company",
    subtitle: "Details Of Company",
    icon: Shield,
  },
  {
    href: "/app/settings/legal",
    title: "Legal",
    subtitle: "Policy",
    icon: ScrollText,
  },
  {
    href: "/app/settings/charges",
    title: "Trade & Charges",
    subtitle: `${formatUsdFromInr(TRADE_CHARGE_INR)} per buy or sell · ${formatUsdFromInr(TRADE_CHARGE_INR * 2)} round trip`,
    icon: Receipt,
  },
] as const;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "G";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "Trader";
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [photoMissing, setPhotoMissing] = useState(false);

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    router.replace("/app");
  };

  return (
    <div className="-mx-4 -mt-4 min-h-full bg-background px-4 py-6 md:-mx-6 md:-mt-6 md:px-6">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#b38b1f,#d3a82f)] text-lg font-extrabold text-white shadow-[0_0_24px_rgba(211,168,47,0.45)] ring-2 ring-[var(--gold-bright)] ring-offset-2 ring-offset-background">
            {initials(user.fullName)}
            {!photoMissing && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/api/user/photo"
                alt="Your profile photo"
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setPhotoMissing(true)}
              />
            )}
          </div>
          <div>
            <p className="text-2xl font-extrabold tracking-tight">{firstName(user.fullName)}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Account Information</p>
          </div>
        </div>

        <nav className="mt-8">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-4 border-b border-border py-4"
              >
                <span className="flex h-10 w-10 items-center justify-center text-[var(--gold-bright)]">
                  <Icon size={26} strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block text-[17px] font-extrabold">{item.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.subtitle}</span>
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-4 py-4 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center text-[var(--gold-bright)]">
              <LogOut size={26} strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-[17px] font-extrabold">Logout</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">Logout</span>
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
