"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DashboardLayout } from "@/components/dashboard-layout";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const isAuthPage = pathname === "/app" || pathname === "/app/signup";
  const isPendingPage = pathname === "/app/pending";
  const isBlockedPage = pathname === "/app/blocked";
  const isShellPage = isAuthPage || isPendingPage || isBlockedPage;

  const isPendingUser = Boolean(user && user.status === "pending");
  const isBlockedUser = Boolean(
    user && (user.status === "rejected" || user.status === "suspended")
  );
  const isActiveUser = Boolean(user && (!user.status || user.status === "active"));

  useEffect(() => {
    if (loading) return;

    if (!user && !isAuthPage) {
      router.replace("/app");
      return;
    }

    if (!user) return;

    if (isBlockedUser && !isBlockedPage && !isAuthPage) {
      router.replace("/app/blocked");
      return;
    }

    if (isPendingUser && !isPendingPage && !isAuthPage) {
      router.replace("/app/pending");
      return;
    }

    if (isActiveUser && (isPendingPage || isBlockedPage)) {
      router.replace("/app/dashboard");
    }
  }, [
    loading,
    user,
    isAuthPage,
    isPendingPage,
    isBlockedPage,
    isPendingUser,
    isBlockedUser,
    isActiveUser,
    router,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] text-white">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-[var(--gold-bright)] animate-spin mx-auto mb-4"></div>
          <p className="text-xs text-gray-400 font-medium tracking-wide">Loading client area...</p>
        </div>
      </div>
    );
  }

  if (!user && !isAuthPage) {
    return <div className="min-h-screen bg-[#0d0d0d]" />;
  }

  if (user && isPendingUser && !isPendingPage && !isAuthPage) {
    return <div className="min-h-screen bg-[#0d0d0d]" />;
  }

  if (user && isBlockedUser && !isBlockedPage && !isAuthPage) {
    return <div className="min-h-screen bg-[#0d0d0d]" />;
  }

  if (isShellPage) {
    return (
      <div className="flex flex-col min-h-screen bg-[#0d0d0d] text-white">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </div>
    );
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
