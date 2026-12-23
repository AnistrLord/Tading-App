"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock3, LogOut, ShieldCheck } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BorderBeam } from "@/components/ui/border-beam";
import { BlurFade } from "@/components/ui/blur-fade";

export default function PendingApprovalPage() {
  const { user, loading, logout, refresh } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/app");
      return;
    }
    if (!user.status || user.status === "active") {
      router.replace("/app/dashboard");
      return;
    }
    if (user.status === "rejected" || user.status === "suspended") {
      router.replace("/app/blocked");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, 15000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const handleLogout = async () => {
    await logout();
    router.push("/app");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] text-white">
        <p className="text-sm text-gray-400">Checking account status...</p>
      </div>
    );
  }

  return (
    <main className="app-login-shell" id="main-content">
      <div className="max-w-md mx-auto w-full px-4 py-16">
        <BlurFade inView>
          <Card className="app-login-card border border-border">
            <BorderBeam
              size={110}
              duration={10}
              colorFrom="#d3a82f"
              colorTo="#f5e7a8"
              borderWidth={1.5}
            />
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-[rgba(211,168,47,0.12)] text-[var(--gold)] flex items-center justify-center">
                <Clock3 size={22} />
              </div>
              <CardTitle className="text-xl font-bold">Awaiting admin approval</CardTitle>
              <CardDescription className="mt-2">
                Thanks for registering, {user.fullName.split(" ")[0] || "trader"}. Your
                account is inactive until an administrator reviews and activates it.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3">
                <ShieldCheck size={16} className="mt-0.5 text-[var(--gold)] shrink-0" />
                <p>
                  You will gain access to trading, funds, and the client portal once your
                  account status is set to active. This page refreshes automatically.
                </p>
              </div>
              <p className="text-xs text-center">
                Signed in as <span className="font-semibold text-foreground">{user.email}</span>
              </p>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => void refresh()}
              >
                Check status now
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full text-red-500 hover:text-red-500"
                onClick={handleLogout}
              >
                <LogOut size={15} className="mr-1.5" />
                Sign out
              </Button>
            </CardFooter>
          </Card>
        </BlurFade>
      </div>
    </main>
  );
}
