"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldAlert } from "lucide-react";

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

export default function BlockedAccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/app");
      return;
    }
    if (user.status === "pending") {
      router.replace("/app/pending");
      return;
    }
    if (!user.status || user.status === "active") {
      router.replace("/app/dashboard");
    }
  }, [user, loading, router]);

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

  const rejected = user.status === "rejected";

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
              <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center">
                <ShieldAlert size={22} />
              </div>
              <CardTitle className="text-xl font-bold">
                {rejected ? "Account application rejected" : "Account suspended"}
              </CardTitle>
              <CardDescription className="mt-2">
                {rejected
                  ? "An administrator declined this account. You cannot trade or access the client portal."
                  : "This account has been suspended. Trading and fund access are blocked until an administrator reactivates it."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-center text-muted-foreground">
                Signed in as <span className="font-semibold text-foreground">{user.email}</span>
              </p>
            </CardContent>
            <CardFooter>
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
