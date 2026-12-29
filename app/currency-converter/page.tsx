import type { Metadata } from "next";
import { Download } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CurrencyConverter } from "@/components/currency-converter";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { TradingViewForexCrossRates } from "@/components/tradingview-forex-cross-rates";
import { TradingViewTickerTape } from "@/components/tradingview-ticker-tape";
import { TradingViewSymbolOverview } from "@/components/tradingview-symbol-overview";
import { TradingViewMarketOverview } from "@/components/tradingview-market-overview";

export const metadata: Metadata = {
  title: "Currency Converter",
  description: "Convert major currencies instantly with Trade India reference rates.",
};

export default function CurrencyConverterPage() {
  return (
    <main className="site-shell" id="main-content">
      <SiteHeader />

      <section className="page-hero">
        <div className="page-hero-inner narrow">
          <BlurFade inView>
            <p className="section-kicker">Tools</p>
          </BlurFade>
          <BlurFade delay={0.1} inView>
            <h1>Currency converter</h1>
          </BlurFade>
          <BlurFade delay={0.2} inView>
            <p>
              Quick reference conversion across major trading currencies. Rates are indicative and
              for planning only — live execution rates may differ.
            </p>
          </BlurFade>
        </div>
      </section>

      <section className="page-section">
        <div className="converter-layout">
          <BlurFade inView className="converter-stage">
            <CurrencyConverter />
          </BlurFade>

          <BlurFade delay={0.12} inView>
            <aside className="page-panel">
              <BorderBeam
                size={70}
                duration={9}
                delay={0.4}
                colorFrom="#d3a82f"
                colorTo="#f0d078"
                borderWidth={1}
              />
              <h2>How to use</h2>
              <ol className="page-steps">
                <li>
                  <strong>Enter an amount</strong>
                  <span>Type any value you want to convert.</span>
                </li>
                <li>
                  <strong>Choose currencies</strong>
                  <span>Pick source and target pairs, or swap them instantly.</span>
                </li>
                <li>
                  <strong>Read the result</strong>
                  <span>See the converted total and the unit rate in one place.</span>
                </li>
              </ol>
              <a
                className="gold-btn"
                href="/downloads/trade-india.apk"
                download
                title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
              >
                Download APK <Download size={16} />
              </a>
            </aside>
          </BlurFade>
        </div>
      </section>

      <TradingViewTickerTape />

      <section className="page-section tight-top">
        <BlurFade delay={0.15} inView>
          <div className="section-head">
            <h2>Real-Time Forex Cross Rates</h2>
            <p>Live interbank currency exchange grid from TradingView feeds.</p>
          </div>
          <div className="mt-8 border border-border rounded-xl p-4 bg-card/60 backdrop-blur-sm hover-lift">
            <TradingViewForexCrossRates className="h-[450px]" />
          </div>
        </BlurFade>
      </section>

      <section className="page-section tight-top">
        <BlurFade delay={0.18} inView>
          <div className="section-head">
            <h2>Major pair snapshots</h2>
            <p>Quick area charts for the pairs traders watch most.</p>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-border rounded-xl p-4 bg-card/60 backdrop-blur-sm hover-lift">
              <TradingViewSymbolOverview symbol="FX_IDC:EURUSD" className="h-[320px]" />
            </div>
            <div className="border border-border rounded-xl p-4 bg-card/60 backdrop-blur-sm hover-lift">
              <TradingViewSymbolOverview symbol="FX_IDC:GBPUSD" className="h-[320px]" />
            </div>
          </div>
        </BlurFade>
      </section>

      <section className="page-section tight-top">
        <BlurFade delay={0.2} inView>
          <div className="section-head">
            <h2>Multi-asset board</h2>
            <p>Forex, crypto, and commodities in one glanceable workspace.</p>
          </div>
          <div className="mt-8 border border-border rounded-xl p-4 bg-card/60 backdrop-blur-sm hover-lift">
            <TradingViewMarketOverview className="h-[480px]" />
          </div>
        </BlurFade>
      </section>

      <SiteFooter />
    </main>
  );
}
