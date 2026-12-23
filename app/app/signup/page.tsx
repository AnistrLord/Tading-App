import type { Metadata } from "next";
import Link from "next/link";

import { SignupForm } from "@/components/signup-form";
import { MoneyGlow } from "@/components/money-glow";
import { BorderBeam } from "@/components/ui/border-beam";
import { BlurFade } from "@/components/ui/blur-fade";
import { Marquee } from "@/components/ui/marquee";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register for your Trade India trading account.",
};

const markets = ["NSE Future", "Stocks", "Commodity", "Cryptocurrency", "Index", "CFD Trading", "Forex", "Intraday"];

export default function SignupPage() {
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

      <div className="app-login-layout app-signup-layout">
        <section className="app-signup-form-wrap">
          <BlurFade delay={0.15} inView className="app-login-form-fade">
            <div className="app-signup-card hover-lift">
              <BorderBeam
                size={130}
                duration={10}
                colorFrom="#d3a82f"
                colorTo="#f5e7a8"
                borderWidth={1.2}
              />
              <div className="app-signup-head">
                <h2>Client Registration</h2>
                <p>
                  Already have an account?{" "}
                  <Link href="/app" className="app-login-link">
                    Sign in
                  </Link>
                </p>
              </div>
              <SignupForm />
            </div>
          </BlurFade>
        </section>
      </div>
    </main>
  );
}
