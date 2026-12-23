import type { Metadata } from "next";
import { BriefcaseBusiness } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join Trade India and help build the next generation of trading experiences.",
};

const perks = [
  "Work on real market products used daily by active traders",
  "High-ownership roles with fast shipping cycles",
  "Learning budget for markets, design, and engineering",
  "Remote-friendly culture with async-first collaboration",
];

export default function CareerPage() {
  return (
    <main className="site-shell" id="main-content">
      <SiteHeader />

      <section className="page-hero">
        <div className="page-hero-inner">
          <BlurFade inView>
            <p className="section-kicker">Careers</p>
          </BlurFade>
          <BlurFade delay={0.1} inView>
            <h1>Build the platform traders actually want to open every morning</h1>
          </BlurFade>
          <BlurFade delay={0.2} inView>
            <p>
              Trade India is hiring people who care about clarity, speed, and market craft. If you
              like shipping polished product in a high-signal environment, you will feel at home
              here.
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
              <h2>Why join us</h2>
              <p>
                You will work close to the product surface — charts, onboarding, payments, support,
                and market education. Small teams, clear goals, and a brand that already has
                traction.
              </p>
              <ul className="page-checklist">
                {perks.map((item) => (
                  <li key={item}>
                    <BriefcaseBusiness size={16} /> {item}
                  </li>
                ))}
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
              <h2>How we hire</h2>
              <ol className="page-steps">
                <li>
                  <strong>Intro chat</strong>
                  <span>A short conversation about your work and what you want next.</span>
                </li>
                <li>
                  <strong>Skills deep-dive</strong>
                  <span>Practical exercise or portfolio walkthrough relevant to the role.</span>
                </li>
                <li>
                  <strong>Team fit</strong>
                  <span>Meet the people you would ship with and align on expectations.</span>
                </li>
              </ol>
            </article>
          </BlurFade>
        </div>
      </section>

      <section className="page-section">
        <BlurFade inView>
          <div className="page-cta-strip">
            <BorderBeam size={120} duration={9} colorFrom="#d3a82f" colorTo="#fff1b8" borderWidth={1.5} />
            <div>
              <h2>Think Trade India sounds like your kind of team?</h2>
              <p>Send a note and introduce yourself — we hire for craft and judgment, not only open tickets.</p>
            </div>
            <a className="gold-btn" href="mailto:careers@tradeindia.ltd">
              Email Careers
            </a>
          </div>
        </BlurFade>
      </section>

      <SiteFooter />
    </main>
  );
}
