"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { isInAppWebView } from "@/lib/in-app";

import { MoneyGlow } from "@/components/money-glow";
import { Marquee } from "@/components/ui/marquee";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BorderBeam } from "@/components/ui/border-beam";
import { BlurFade } from "@/components/ui/blur-fade";

const markets = ["NSE Future", "Stocks", "Commodity", "Cryptocurrency", "Index", "CFD Trading", "Forex", "Intraday"];

const initialFormData = {
  email: "",
  password: "",
};

const ADMIN_ONLY_ON_WEB = "The admin panel is available on the website only.";

function isAdminAccount(account?: { role?: string; email?: string } | null) {
  if (!account) return false;
  return (
    account.role === "admin" ||
    (account.email?.toLowerCase().includes("admin") ?? false)
  );
}

export default function AppLoginPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user, loading: authLoading, refresh, logout } = useAuth();

  // The sign-in form always shows, even to someone already signed in; it only
  // moves on after they submit it. The admin panel is web-only though, so an
  // admin session inside the Android shell is signed out here.
  useEffect(() => {
    if (authLoading || !user) return;
    if (isInAppWebView() && isAdminAccount(user)) {
      void logout().then(() => setError(ADMIN_ONLY_ON_WEB));
    }
  }, [authLoading, user, logout]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      const nextUser = data.user;
      // Checked before refresh(): otherwise the redirect below races the
      // sign-out the effect would kick off once the admin lands in context.
      if (isInAppWebView() && isAdminAccount(nextUser)) {
        await logout();
        setError(ADMIN_ONLY_ON_WEB);
        return;
      }

      await refresh();
      if (nextUser?.status === "pending") {
        router.push("/app/pending");
      } else {
        router.push("/app/dashboard");
      }
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-login-shell" id="main-content">
      <div className="app-login-bg" aria-hidden="true">
        <MoneyGlow />
        <Marquee pauseOnHover className="app-login-tape [--duration:28s]">
          {markets.map((item) => (
            <span className="marquee-chip" key={item}>
              {item}
            </span>
          ))}
        </Marquee>
      </div>

      <div className="app-login-layout">
        <section className="app-login-form-wrap">
          <BlurFade delay={0.15} inView className="app-login-form-fade">
            <Card className="app-login-card hover-lift border-2 border-globle-gold/20">
              <BorderBeam
                size={110}
                duration={9}
                colorFrom="#d3a82f"
                colorTo="#f5e7a8"
                borderWidth={1.8}
              />
              <CardHeader>
              <CardTitle>Sign in</CardTitle>
              <CardDescription>
                Enter your credentials to access your trading account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="app-login-form" onSubmit={handleSubmit}>
                <div className="app-login-field">
                  <Label htmlFor="email">Email or mobile number</Label>
                  <Input
                    id="email"
                    name="email"
                    type="text"
                    placeholder="you@example.com or 9876543210"
                    autoComplete="username"
                    required
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
                <div className="app-login-field">
                  <div className="app-login-field-head">
                    <Label htmlFor="password">Password</Label>
                    <Link href="/contact" className="app-login-forgot">
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="text"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>
                {error && <p className="app-login-error" role="alert">{error}</p>}
                <Button type="submit" className="app-login-submit" size="lg" disabled={loading}>
                  {loading ? "Signing in…" : "Sign in"}
                  <ArrowRight />
                </Button>
              </form>
            </CardContent>
            <CardFooter className="app-login-footer">
              <p>
                New to Trade India?{" "}
                <Link href="/app/signup" className="app-login-link">
                  Create an account
                </Link>
              </p>
            </CardFooter>
            </Card>
          </BlurFade>
        </section>
      </div>
    </main>
  );
}
