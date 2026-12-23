import type { Metadata } from "next";
import { CircleCheck, Download, Eye, Target, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Trade India — a transparent multi-asset platform built for modern traders.",
};

const values = [
  {
    icon: Target,
    title: "Clarity first",
    text: "Simple tools, clear pricing, and market access without the noise.",
  },
  {
    icon: Eye,
    title: "Full transparency",
    text: "Integrated wallet flows designed so deposits, margins, and P&L stay visible.",
  },
  {
    icon: Users,
    title: "Trader-led support",
    text: "Counselors who understand live markets and help you move with confidence.",
  },
];

export default function AboutUsPage() {
  return (
    <main className="site-shell" id="main-content">
      <SiteHeader />

      <section className="page-hero">
        <div className="page-hero-inner">
          <BlurFade inView>
            <p className="section-kicker">About Trade India</p>
          </BlurFade>
          <BlurFade delay={0.1} inView>
            <h1>Built for traders who want speed without complexity</h1>
          </BlurFade>
          <BlurFade delay={0.2} inView>
            <p>
              Trade India is a multi-asset platform for stocks, commodities, forex, indices,
              and crypto — with zero brokerage, high margin tools, and support that stays online
              with the market.
            </p>
          </BlurFade>
        </div>
      </section>

      <section className="page-section">
        <div className="page-grid-2">
          <BlurFade inView>
            <article className="page-panel">
              <BorderBeam
                size={80}
                duration={8}
                colorFrom="#d3a82f"
                colorTo="#f0d078"
                borderWidth={1}
              />
              <h2>Who we are</h2>
              <p>
                We built Trade India for people who want institutional-feeling tools without
                enterprise friction. From first deposit to live execution, the product is designed
                around clarity, speed, and trust.
              </p>
              <ul className="page-checklist">
                <li>
                  <CircleCheck size={16} /> Access across 18,000+ markets
                </li>
                <li>
                  <CircleCheck size={16} /> Instant deposit and withdrawal flows
                </li>
                <li>
                  <CircleCheck size={16} /> Multi-platform web and mobile trading
                </li>
                <li>
                  <CircleCheck size={16} /> 24/7 customer guidance
                </li>
              </ul>
            </article>
          </BlurFade>

          <BlurFade delay={0.12} inView>
            <article className="page-panel accent">
              <BorderBeam
                size={80}
                duration={8}
                delay={0.5}
                colorFrom="#f0d078"
                colorTo="#b38b1f"
                borderWidth={1}
              />
              <h2>Our mission</h2>
              <p>
                Make serious trading feel approachable. Whether you are managing an intraday book or
                building long-term market skill, Trade India keeps the path clean: open an account,
                fund securely, and trade with conviction.
              </p>
              <div className="page-stat-row">
                <div>
                  <strong>200K+</strong>
                  <span>customers</span>
                </div>
                <div>
                  <strong>500×</strong>
                  <span>margin tools</span>
                </div>
                <div>
                  <strong>0</strong>
                  <span>brokerage</span>
                </div>
              </div>
            </article>
          </BlurFade>
        </div>
      </section>

      <section className="page-section tight-top">
        <BlurFade inView>
          <div className="section-head">
            <h2>What we stand for</h2>
            <p>Three principles shape every product decision at Trade India.</p>
          </div>
        </BlurFade>
        <div className="page-card-grid">
          {values.map((item, i) => {
            const Icon = item.icon;
            return (
              <BlurFade key={item.title} delay={0.08 * i} inView>
                <article className="page-card hover-lift">
                  <BorderBeam
                    size={60}
                    duration={9}
                    delay={i * 0.35}
                    colorFrom="#d3a82f"
                    colorTo="#f0d078"
                    borderWidth={1}
                  />
                  <div className="why-icon">
                    <Icon size={24} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              </BlurFade>
            );
          })}
        </div>
      </section>

      <section className="page-section">
        <BlurFade inView>
          <div className="page-cta-strip">
            <BorderBeam size={120} duration={9} colorFrom="#d3a82f" colorTo="#fff1b8" borderWidth={1.5} />
            <div>
              <h2>Ready to trade with us?</h2>
              <p>Open a live account and experience a cleaner path to the markets.</p>
            </div>
            <a
              className="gold-btn"
              href="/downloads/trade-india.apk"
              download
              title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
            >
              Download APK <Download size={16} />
            </a>
          </div>
        </BlurFade>
      </section>

      <SiteFooter />
    </main>
  );
}
