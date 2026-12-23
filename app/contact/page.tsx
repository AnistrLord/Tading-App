import type { Metadata } from "next";
import { Headphones, Mail, MapPin, Phone } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/contact-form";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the Trade India desk — account help, funding questions, or partnership enquiries.",
};

const channels = [
  {
    icon: Mail,
    title: "Email",
    text: "support@tradeindia.ltd",
    href: "mailto:support@tradeindia.ltd",
  },
  {
    icon: Phone,
    title: "WhatsApp / Phone",
    text: "24/7 trader support via chat",
    href: undefined,
  },
  {
    icon: MapPin,
    title: "Head office",
    text: "Available on request for verified partners",
    href: undefined,
  },
];

export default function ContactPage() {
  return (
    <main className="site-shell" id="main-content">
      <SiteHeader />

      <section className="page-hero" id="contact">
        <div className="page-hero-inner">
          <BlurFade inView>
            <p className="section-kicker">Get in touch</p>
          </BlurFade>
          <BlurFade delay={0.1} inView>
            <h1>We&apos;re here whenever the market is</h1>
          </BlurFade>
          <BlurFade delay={0.2} inView>
            <p>
              Account questions, funding issues, or just exploring Trade India — send us a note and
              our desk will follow up.
            </p>
          </BlurFade>
        </div>
      </section>

      <section className="page-section tight-top">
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
              <h2>Send a message</h2>
              <p>Fill in the form and our team will get back to you within one business day.</p>
              <div className="contact-form-wrap">
                <ContactForm />
              </div>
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
              <h2>Other ways to reach us</h2>
              <p>
                Already have an account? Open a support ticket from your dashboard for the
                fastest response.
              </p>
              <ul className="contact-channels">
                {channels.map((channel) => {
                  const Icon = channel.icon;
                  const content = (
                    <>
                      <span className="contact-channel-icon">
                        <Icon size={18} />
                      </span>
                      <span>
                        <span className="contact-channel-title">{channel.title}</span>
                        <span className="contact-channel-text">{channel.text}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={channel.title}>
                      {channel.href ? (
                        <a href={channel.href} className="contact-channel">
                          {content}
                        </a>
                      ) : (
                        <span className="contact-channel">{content}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <a href="/app/settings/support" className="contact-ticket-link">
                <Headphones size={16} /> Open a support ticket instead
              </a>
            </article>
          </BlurFade>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
