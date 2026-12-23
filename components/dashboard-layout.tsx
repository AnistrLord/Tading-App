"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  ClipboardList,
  Wallet,
  Settings,
  ShieldAlert,
  UserRound,
  Landmark,
  TicketCheck,
  MessageSquare,
  LogOut,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useIsInAppWebView } from "@/lib/in-app";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { MarketSearch } from "@/components/market-search";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  /** Shown in the phone-width bottom bar, where the full label will not fit. */
  short?: string;
  href: string;
  icon: LucideIcon;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const isAdminRoute = pathname.startsWith("/admin");
  const isAdmin = user?.role === "admin" || user?.email?.toLowerCase().includes("admin");

  // False during SSR so the server-rendered markup still matches.
  const inApp = useIsInAppWebView();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const clientNavItems: NavItem[] = [
    { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
    { label: "Portfolio", href: "/app/trading", icon: TrendingUp },
    { label: "Orders", href: "/app/orders", icon: ClipboardList },
    { label: "Fund", href: "/app/fund", icon: Wallet },
    { label: "More info", href: "/app/settings", icon: Settings },
  ];
  // The admin panel is web-only - the Android shell refuses to load /admin, so
  // the link would be a dead end there.
  if (isAdmin && !inApp) {
    clientNavItems.push({ label: "Admin Panel", href: "/admin", icon: ShieldAlert });
  }

  const adminNavItems: NavItem[] = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Bank Account", short: "Bank", href: "/admin/accounts", icon: Landmark },
    { label: "Ticket Check", short: "Tickets", href: "/admin/tickets", icon: TicketCheck },
    { label: "Contact Messages", short: "Messages", href: "/admin/contact", icon: MessageSquare },
  ];

  const navItems = isAdminRoute ? adminNavItems : clientNavItems;
  // Admin gets a fifth entry on mobile (Logout), so these carry short labels
  // that still fit a phone-width row.
  const mobileNavItems = isAdminRoute ? adminNavItems : clientNavItems.slice(0, 5);

  const isNavActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    if (href === "/admin/accounts") return pathname.startsWith("/admin/accounts");
    if (href === "/admin/tickets") return pathname.startsWith("/admin/tickets");
    if (href === "/admin/contact") return pathname.startsWith("/admin/contact");
    if (href === "/admin/trades") {
      return (
        pathname.startsWith("/admin/trades") ||
        pathname.startsWith("/admin/deposits") ||
        pathname.startsWith("/admin/withdrawals")
      );
    }
    if (pathname === href) return true;
    if (href === "/app/dashboard") return false;
    return pathname.startsWith(`${href}/`);
  };

  const crumb = pathname.split("/").pop() ?? "";
  const pageTitle =
    pathname === "/admin"
      ? "Dashboard"
      : pathname.startsWith("/admin/accounts")
        ? "Bank Account"
        : pathname.startsWith("/admin/tickets")
          ? "Ticket Check"
          : pathname.startsWith("/admin/contact")
            ? "Contact Messages"
            : pathname.startsWith("/admin/trades")
            ? "Trades"
            : crumb === "trading"
            ? "Portfolio"
            : crumb === "settings"
              ? "More info"
              : crumb === "charges"
                ? "Trade & Charges"
                : crumb;

  return (
    <div className="portal-shell font-sans">
      {/* Desktop Sidebar */}
      <aside className="portal-sidebar">
        <div>
          <div className="portal-sidebar-logo">
            <BrandMark size={32} className="mr-2 shadow-[0_0_12px_rgba(211,168,47,0.2)]" />
            <span>
              Trade <b>India</b>
            </span>
          </div>
          
          <nav className="portal-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isNavActive(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn("portal-nav-link", isActive && "is-active")}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="portal-sidebar-footer">
          <div className="portal-user-card">
            <div className="w-8 h-8 rounded-full bg-[rgba(211,168,47,0.14)] text-[var(--gold-soft)] flex items-center justify-center">
              <UserRound size={16} />
            </div>
            <div className="portal-user-info">
              <span className="portal-user-name">{user?.fullName || "Account"}</span>
              <span className="portal-user-email">{user?.email || ""}</span>
            </div>
          </div>

          {isAdminRoute && (
            <button
              type="button"
              onClick={handleLogout}
              className="portal-nav-link"
              style={{ width: "100%", justifyContent: "flex-start" }}
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="portal-main">
        {/* Top Navbar */}
        <header className="portal-header">
          <div className="portal-header-left">
            {/* Show brand mark on mobile header only */}
            <div className="md:hidden flex items-center gap-2 text-[var(--gold-soft)] font-bold text-sm">
              <BrandMark size={24} className="shadow-[0_0_12px_rgba(211,168,47,0.2)]" />
              <span>Trade India</span>
            </div>
            <h1 className="hidden text-xs font-semibold text-muted-foreground md:block">
              {isAdminRoute ? "Admin" : "Client Portal"} &gt;{" "}
              <span className="text-[var(--gold-soft)] font-bold capitalize">{pageTitle}</span>
            </h1>
          </div>
          
          <div className="portal-header-right">
            <MarketSearch />
            <ThemeToggle />
          </div>
        </header>

        {/* Portal Page Content */}
        <main className="portal-content">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="portal-bottom-nav">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = isNavActive(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn("portal-bottom-link", isActive && "is-active")}
            >
              <Icon size={20} />
              <span>{item.short ?? item.label}</span>
            </Link>
          );
        })}
        {/* The sidebar - and with it the only other logout control - is hidden
            below 768px, so admins on a phone need one here. */}
        {isAdminRoute && (
          <button
            type="button"
            onClick={handleLogout}
            className="portal-bottom-link"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        )}
      </nav>
    </div>
  );
}
