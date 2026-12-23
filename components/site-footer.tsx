import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

const footerCols = [
  {
    title: "About us",
    links: [
      { label: "About Us", href: "/about-us" },
      { label: "Career", href: "/career" },
      { label: "Currency converter", href: "/currency-converter" },
      { label: "Contact Us", href: "/contact" },
      { label: "Privacy Policy", href: "/#" },
    ],
  },
  {
    title: "Product",
    links: [
      { label: "Stocks", href: "/#products" },
      { label: "Commodity", href: "/#products" },
      { label: "Index", href: "/#products" },
      { label: "Cryptocurrency", href: "/#products" },
      { label: "CFD Trading", href: "/#products" },
    ],
  },
  {
    title: "Knowledge",
    links: [
      { label: "Margin Trading", href: "/#knowledge" },
      { label: "Equity Trading", href: "/#knowledge" },
      { label: "Intraday Trading", href: "/#knowledge" },
      { label: "Commodity Trading", href: "/#knowledge" },
      { label: "Futures and Options", href: "/#knowledge" },
    ],
  },
  {
    title: "Other",
    links: [
      { label: "Downloads", href: "/#downloads" },
      { label: "Sign In", href: "/app" },
      { label: "Create Account", href: "/app/signup" },
      { label: "Currency Converter", href: "/currency-converter" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-grid">
        <div className="footer-brand">
          <Link className="brand" href="/">
            <BrandMark className="brand-mark" />
            <span>
              Trade <b>India</b>
            </span>
          </Link>
          <p>
            Trade India: Your one-stop platform for Intraday Trading in Stocks, Commodities,
            Forex, and Cryptocurrencies. Streamlining investments with simplicity and transparency.
          </p>
        </div>
        {footerCols.map((col) => (
          <div key={col.title} className="footer-col">
            <h4>{col.title}</h4>
            {col.links.map((link) => (
              <Link href={link.href} key={link.label}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <span>Copyright © 2025. Trade India | All rights reserved.</span>
        <div className="socials">
          <Link href="/contact" aria-label="Telegram">
            T
          </Link>
          <Link href="/contact" aria-label="Instagram">
            I
          </Link>
        </div>
      </div>
    </footer>
  );
}
