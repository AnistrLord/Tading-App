import type { CSSProperties } from "react";
import Link from "next/link";
import {
  Apple,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CircleCheck,
  CreditCard,
  Download,
  Handshake,
  Headphones,
  Laptop,
  LogIn,
  Lock,
  Monitor,
  ShieldCheck,
  Smartphone,
  Star,
  Tablet,
  UserPlus,
  Wallet,
  Zap,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroProof } from "@/components/hero-proof";
import { MoneyGlow } from "@/components/money-glow";
import { ShimmerLink } from "@/components/shimmer-link";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { Marquee } from "@/components/ui/marquee";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TradingViewSymbolOverview } from "@/components/tradingview-symbol-overview";
import { TradingViewTickerTape } from "@/components/tradingview-ticker-tape";
import { TradingViewMarketOverview } from "@/components/tradingview-market-overview";
import { TradingViewForexCrossRates } from "@/components/tradingview-forex-cross-rates";

const candles = [
  { x: 12, high: 92, low: 170, open: 140, close: 112, positive: true },
  { x: 28, high: 78, low: 158, open: 118, close: 145, positive: false },
  { x: 44, high: 58, low: 142, open: 120, close: 84, positive: true },
  { x: 60, high: 70, low: 150, open: 98, close: 128, positive: false },
  { x: 76, high: 40, low: 120, open: 90, close: 62, positive: true },
  { x: 90, high: 24, low: 98, open: 56, close: 78, positive: false },
];

const whyCards = [
  {
    icon: UserPlus,
    title: "Register in 10 Sec",
    text: "Create your online account in our portal in less than 10 seconds with our automated wallet and start trading.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    text: "Trade India customer-friendly expert team is available 24/7 to guide you with all your needs through WhatsApp.",
  },
  {
    icon: Handshake,
    title: "100% Trusted service",
    text: "Transparency and trust are the priority. Our wallet is integrated and developed keeping transparency at the core.",
  },
  {
    icon: Wallet,
    title: "Instant withdrawal & deposit",
    text: "Trade India automated wallet deposits and withdrawals are instant.",
  },
  {
    icon: CreditCard,
    title: "Payment methods",
    text: "Multiple methods of payment are available, like bank transfer, Paytm, Google Pay, Net banking, PhonePe, Mobikwik.",
  },
  {
    icon: Lock,
    title: "Data security",
    text: "Our top priority is the security of customer data and information. We do not share with anyone at any point.",
  },
];

const platforms = [
  {
    icon: Monitor,
    title: "Web Trader",
    text: "Full-power trading from any browser — no install, synced watchlists, one-click orders.",
    badge: "Instant access",
  },
  {
    icon: Laptop,
    title: "Desktop App",
    text: "Native multi-chart workspace with hotkeys, depth of market, and ultra-low latency fills.",
    badge: "Pro workspace",
  },
  {
    icon: Apple,
    title: "iOS App",
    text: "Trade on the move with Face ID login, live alerts, and a clean mobile order ticket.",
    badge: "App Store",
  },
  {
    icon: Smartphone,
    title: "Android App",
    text: "Material-fast execution, biometric unlock, and push alerts when your levels hit.",
    badge: "Direct APK",
  },
  {
    icon: Tablet,
    title: "Tablet Ready",
    text: "Landscape charts built for iPad and Android tablets — desk energy, pocket freedom.",
    badge: "Split view",
  },
  {
    icon: Zap,
    title: "API Access",
    text: "REST & streaming endpoints for algos, dashboards, and custom risk tooling.",
    badge: "Developers",
  },
];

const trustCards = [
  {
    icon: BarChart3,
    title: "Simplified Trading",
    text: "Trade assets effortlessly with our user-friendly platform, perfect for both beginners and pros.",
  },
  {
    icon: BookOpen,
    title: "Enhanced Learning",
    text: "Expand your trading skills with in-depth methods, setting you on the path to financial success.",
  },
  {
    icon: Headphones,
    title: "Faster Support",
    text: "Our responsive trading counselors are ready to assist you promptly, ensuring a smooth trading journey.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Payments",
    text: "Rest easy with our safe and trusted payment options, protecting your valuable investments.",
  },
];

const testimonials = [
  {
    quote:
      "I highly recommend Trade India to anyone serious about trading. It's easy to use, informative, and delivers real results!",
    name: "Priya Patel",
    role: "Investment Manager",
  },
  {
    quote:
      "Using Trade India has been a game-changer for me. Accessible, transparent, and backed by a supportive community. Truly impressive!",
    name: "Rajesh Gupta",
    role: "Financial Analyst",
  },
  {
    quote:
      "Trading with Trade India has simplified my investment journey. Great platform, with excellent support, and impressive returns.",
    name: "Shayna John",
    role: "Creative Inc.",
  },
  {
    quote:
      "Zero brokerage and high margin tools helped me scale faster. The platform feels premium without complexity.",
    name: "Aman Verma",
    role: "Day Trader",
  },
];

const markets = [
  "NSE Future",
  "Stocks",
  "Commodity",
  "Cryptocurrency",
  "Index",
  "CFD Trading",
  "Forex",
  "Intraday",
];

export default function Home() {
  return (
    <main className="site-shell" id="main-content">
      <SiteHeader />
      <TradingViewTickerTape />

      <section className="hero" id="top">
        <MoneyGlow />
        <div className="chart-backdrop" aria-hidden="true">
          <div className="grid-lines" />
          {candles.map((c) => (
            <span
              key={c.x}
              className={`candle ${c.positive ? "up" : "down"}`}
              style={
                {
                  left: `${c.x}%`,
                  height: `${c.low - c.high}px`,
                  top: `${c.high}px`,
                  "--body-top": `${c.open - c.high}px`,
                  "--body-height": `${Math.abs(c.close - c.open)}px`,
                } as CSSProperties
              }
            />
          ))}
          <svg viewBox="0 0 500 230" preserveAspectRatio="none">
            <path d="M0 190 C55 170 68 205 116 147 S178 135 223 110 S287 140 330 72 S410 102 500 22" />
          </svg>
        </div>

        <div className="hero-copy">
          <BlurFade delay={0.05} inView>
            <div className="eyebrow-wrap">
              <span className="eyebrow shiny-gold">Built for the next market move</span>
            </div>
          </BlurFade>

          <BlurFade delay={0.12} inView>
            <h1>
              Empower Your Trading and Investments with{" "}
              <span className="title-shimmer">Trade India</span>
            </h1>
          </BlurFade>

          <BlurFade delay={0.2} inView>
            <HeroProof />
          </BlurFade>

          <BlurFade delay={0.28} inView>
            <p className="hero-text">
              Instantaneous trading made simple, with a wealth of market insights and real-time
              updates for seamless trading experiences.
            </p>
          </BlurFade>

          <BlurFade delay={0.34} inView>
            <div className="hero-actions">
              <ShimmerLink
                href="/app/signup"
                className="primary-shimmer"
                background="linear-gradient(135deg,#b38b1f,#d3a82f)"
                shimmerColor="#fff7d6"
              >
                <UserPlus size={16} /> Sign Up Free
              </ShimmerLink>
              <Link className="secondary-cta" href="/app">
                <LogIn size={15} /> Sign In
              </Link>
              <a
                className="secondary-cta is-ghost"
                href="/downloads/trade-india.apk"
                download
                title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
              >
                <Download size={15} /> Download App
              </a>
            </div>
          </BlurFade>

          <BlurFade delay={0.37} inView>
            <p className="hero-steps">
              <span>
                <b>1</b> Create your account
              </span>
              <span>
                <b>2</b> Download the app
              </span>
              <span>
                <b>3</b> Fund &amp; start trading
              </span>
            </p>
          </BlurFade>

          <BlurFade delay={0.44} inView>
            <div className="proof-row">
              <span>
                <CircleCheck size={16} /> Easy to Use
              </span>
              <span>
                <CircleCheck size={16} /> Across 18000+ Markets
              </span>
              <span>
                <Zap size={16} /> Up to 500× Margin
              </span>
            </div>
          </BlurFade>
        </div>

        <BlurFade delay={0.25} direction="left" inView className="market-window-wrap">
          <div className="market-window" id="markets">
            <BorderBeam size={90} duration={7} colorFrom="#d3a82f" colorTo="#f5e7a8" borderWidth={1.5} />
            <div className="window-top mb-3">
              <span>
                <i className="asset-icon">₿</i> BTC / USD Live Feed
              </span>
              <span className="live-label inline-flex items-center gap-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Active
              </span>
            </div>
            <div className="w-full h-[320px] rounded-lg overflow-hidden bg-transparent">
              <TradingViewSymbolOverview
                symbol="COINBASE:BTCUSD"
                className="h-[320px]"
              />
            </div>
          </div>
        </BlurFade>
      </section>

      <section className="why-section" id="about">
        <BlurFade inView>
          <div className="section-head">
            <h2>Why Trade India?</h2>
            <p>
              Instantaneous Trading Made Simple, with a Wealth of Market Insights and Real-Time
              Updates for Seamless Trading Experiences.
            </p>
          </div>
        </BlurFade>
        <div className="why-grid">
          {whyCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <BlurFade key={card.title} delay={0.08 * i} inView>
                <article className="why-card hover-lift">
                  <BorderBeam
                    size={70}
                    duration={8}
                    delay={i * 0.4}
                    colorFrom="#d3a82f"
                    colorTo="#f0d078"
                    borderWidth={1}
                  />
                  <div className="why-icon">
                    <Icon size={28} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </article>
              </BlurFade>
            );
          })}
        </div>
      </section>

      <section className="markets-banner" id="products">
        <div className="markets-banner-inner">
          <BlurFade inView>
            <h2>
              Available Markets : <span>NSE Future</span>
            </h2>
          </BlurFade>
          <BlurFade delay={0.1} inView>
            <Link className="gold-btn" href="/currency-converter">
              Explore Market <ArrowUpRight size={16} />
            </Link>
          </BlurFade>
        </div>
      </section>

      <section className="platform-section" id="downloads">
        <BlurFade inView>
          <div className="section-head">
            <p className="section-kicker">Trade anywhere</p>
            <h2>Multi-Platform Support</h2>
            <p>Smart. Simple. Everywhere — one account, every screen, zero friction.</p>
            <p className="section-note">
              Already registered? Just download and sign in. New here?{" "}
              <Link className="inline-link" href="/app/signup">
                Create your account first
              </Link>{" "}
              — it takes under a minute.
            </p>
          </div>
        </BlurFade>

        <div className="platform-stage">
          <BlurFade delay={0.08} inView className="platform-showcase-wrap">
            <div className="platform-showcase" aria-hidden="true">
              <BorderBeam
                size={110}
                duration={10}
                colorFrom="#d3a82f"
                colorTo="#f5e7a8"
                borderWidth={1.2}
              />
              <div className="device-desk">
                <div className="device-bezel">
                  <span className="device-dot" />
                  <span className="device-dot" />
                  <span className="device-dot" />
                  <span className="device-url">www.globalfxtrader.in</span>
                </div>
                <div className="device-screen">
                  <div className="device-side">
                    <small>Portfolio</small>
                    <strong>$248,920</strong>
                    <em>+4.62% today</em>
                  </div>
                  <div className="device-chart">
                    <svg viewBox="0 0 220 90" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="platFill" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0" stopColor="#d3a82f" stopOpacity=".35" />
                          <stop offset="1" stopColor="#d3a82f" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        className="device-area"
                        d="M0 72 C28 68 40 50 62 54 S96 28 118 36 S156 18 178 26 S204 12 220 8 V90 H0Z"
                      />
                      <path
                        className="device-line"
                        d="M0 72 C28 68 40 50 62 54 S96 28 118 36 S156 18 178 26 S204 12 220 8"
                      />
                    </svg>
                    <div className="device-ticks">
                      <span>NIFTY</span>
                      <span>BTC</span>
                      <span>GOLD</span>
                      <span>EUR</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="device-phone">
                <div className="phone-notch" />
                <div className="phone-body">
                  <small>Live P&amp;L</small>
                  <strong>+₹18,420</strong>
                  <div className="phone-bars">
                    <i style={{ height: "42%" }} />
                    <i style={{ height: "68%" }} />
                    <i style={{ height: "54%" }} />
                    <i style={{ height: "86%" }} />
                    <i style={{ height: "62%" }} />
                  </div>
                  <span className="phone-pill">Synced · Secure</span>
                </div>
              </div>
              <div className="device-glow" />
            </div>
          </BlurFade>

          <div className="platform-grid">
            {platforms.map((item, i) => {
              const Icon = item.icon;
              return (
                <BlurFade key={item.title} delay={0.06 * i} inView>
                  <article className="platform-card hover-lift">
                    <BorderBeam
                      size={60}
                      duration={9}
                      delay={i * 0.35}
                      colorFrom="#d3a82f"
                      colorTo="#f0d078"
                      borderWidth={1}
                    />
                    <div className="platform-card-top">
                      <div className="platform-icon">
                        <Icon size={22} />
                      </div>
                      <span className="platform-badge">{item.badge}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                    {item.title === "Android App" && (
                      <a
                        className="gold-btn"
                        href="/downloads/trade-india.apk"
                        download
                        title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
                      >
                        Download APK <ArrowUpRight size={16} />
                      </a>
                    )}
                  </article>
                </BlurFade>
              );
            })}
          </div>
        </div>
      </section>

      <section className="why-section" id="live-markets" aria-label="Live markets">
        <BlurFade inView>
          <div className="section-head">
            <h2>Live Market Workspace</h2>
            <p>
              Real-time forex, crypto, and commodity boards powered by TradingView — the same feeds
              that power your client portal.
            </p>
          </div>
        </BlurFade>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8 max-w-6xl mx-auto px-4">
          <BlurFade delay={0.08} inView>
            <article className="why-card hover-lift !p-4">
              <BorderBeam
                size={70}
                duration={8}
                colorFrom="#d3a82f"
                colorTo="#f0d078"
                borderWidth={1}
              />
              <h3 className="mb-3 text-lg font-semibold">Market Overview</h3>
              <TradingViewMarketOverview className="h-[460px]" />
            </article>
          </BlurFade>
          <BlurFade delay={0.14} inView>
            <article className="why-card hover-lift !p-4">
              <BorderBeam
                size={70}
                duration={9}
                delay={0.3}
                colorFrom="#d3a82f"
                colorTo="#f0d078"
                borderWidth={1}
              />
              <h3 className="mb-3 text-lg font-semibold">Forex Cross Rates</h3>
              <TradingViewForexCrossRates className="h-[460px]" />
            </article>
          </BlurFade>
        </div>
      </section>

      <section className="trust-section" id="knowledge">
        <BlurFade inView>
          <div className="section-head light">
            <h2>The Most Trusted Trading Platform.</h2>
            <p>We&apos;re constantly improving our trading platform, trying to make it the best on the market.</p>
          </div>
        </BlurFade>
        <div className="trust-grid">
          {trustCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <BlurFade key={card.title} delay={0.08 * i} inView>
                <article className="trust-card hover-lift">
                  <div className="trust-icon">
                    <Icon size={30} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </article>
              </BlurFade>
            );
          })}
        </div>
      </section>

      <section className="testimonials-section">
        <BlurFade inView>
          <div className="section-head">
            <h2 className="gold-title">What our Customer Says</h2>
            <p>
              Get a glimpse of customer satisfaction and understand their experiences through
              authentic feedback directly from our community.
            </p>
          </div>
        </BlurFade>
        <Marquee pauseOnHover className="testimonials-marquee [--duration:42s]">
          {testimonials.map((item) => (
            <article className="testimonial-card hover-lift" key={item.name}>
              <div className="stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" />
                ))}
              </div>
              <p>{item.quote}</p>
              <div className="person">
                <span className="avatar">{item.name.charAt(0)}</span>
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.role}</small>
                </div>
              </div>
            </article>
          ))}
        </Marquee>
      </section>

      <section className="cta-section" id="cta">
        <div className="cta-banner">
          <BorderBeam size={120} duration={9} colorFrom="#d3a82f" colorTo="#fff1b8" borderWidth={1.5} />
          <h2>Your Journey to Wealth Starts Today</h2>
          <div className="cta-actions">
            <ShimmerLink
              href="/app/signup"
              className="cta-shimmer"
              background="linear-gradient(135deg,#b38b1f,#d3a82f)"
              shimmerColor="#fff8df"
            >
              <UserPlus size={16} /> Sign Up Free
            </ShimmerLink>
            <a
              className="cta-secondary"
              href="/downloads/trade-india.apk"
              download
              title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
            >
              <Download size={15} /> Download App
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
