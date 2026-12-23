"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { useAuth } from "@/lib/auth-context";

import { MoneyGlow } from "@/components/money-glow";
import { Marquee } from "@/components/ui/marquee";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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

export default function AdminLoginPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();

  useEffect(() => {
    if (authLoading || !user) return;
    if (user.role === "admin" || user.email.toLowerCase().includes("admin")) {
      router.replace("/admin");
      return;
    }
    router.replace("/app/dashboard");
  }, [authLoading, user, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/admin-login", {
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

      await refresh();
      router.push("/admin");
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
                <CardTitle>Admin sign in</CardTitle>
                <CardDescription>
                  Enter your admin credentials to access the control panel.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="app-login-form" onSubmit={handleSubmit}>
                  <div className="app-login-field">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="admin@example.com"
                      autoComplete="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="app-login-field">
                    <div className="app-login-field-head">
                      <Label htmlFor="password">Password</Label>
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
            </Card>
          </BlurFade>
        </section>
      </div>
    </main>
  );
}
