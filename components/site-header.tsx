"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  Download,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/brand-mark";

const nav = [
  {
    label: "About us",
    href: "/about-us",
    items: [
      { label: "About Us", href: "/about-us" },
      { label: "Career", href: "/career" },
      { label: "Currency converter", href: "/currency-converter" },
    ],
  },
  {
    label: "Knowledge Center",
    href: "/#knowledge",
    items: [
      { label: "Equity Training", href: "/#knowledge" },
      { label: "Futures and Options", href: "/#knowledge" },
      { label: "Commodity Trading", href: "/#knowledge" },
      { label: "Margin Trading", href: "/#knowledge" },
      { label: "Intraday Trading", href: "/#knowledge" },
      { label: "Crypto Trading", href: "/#knowledge" },
    ],
  },
  {
    label: "Products",
    href: "/#products",
    items: [
      { label: "Index", href: "/#products" },
      { label: "Stocks", href: "/#products" },
      { label: "Commodity", href: "/#products" },
      { label: "Cryptocurrency", href: "/#products" },
      { label: "CFD Trading", href: "/#products" },
    ],
  },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const navId = useId();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!openMenu && !open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setOpen(false);
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [openMenu, open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    setOpenMenu(null);
    router.push("/");
  };

  const firstName = user?.fullName?.trim().split(/\s+/)[0] ?? "";

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className={cn("site-header", scrolled && "is-scrolled")}>
        <div className="site-header-inner">
          <Link className="brand" href="/" aria-label="Trade India home">
            <BrandMark className="brand-mark" priority />
            <span>
              Trade <b>India</b>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Main navigation" ref={navRef}>
            {nav.map((group) => {
              const menuId = `${navId}-${group.label.replace(/\s+/g, "-").toLowerCase()}`;
              const isOpen = openMenu === group.label;

              return (
                <div
                  className={cn("nav-dropdown", isOpen && "is-open")}
                  key={group.label}
                >
                  <button
                    type="button"
                    className="nav-dropdown-trigger"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-controls={menuId}
                    onClick={() =>
                      setOpenMenu((current) =>
                        current === group.label ? null : group.label
                      )
                    }
                  >
                    {group.label}
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  <div
                    className="dropdown-menu"
                    id={menuId}
                    role="menu"
                    aria-hidden={!isOpen}
                  >
                    {group.items.map((item) => (
                      <Link
                        href={item.href}
                        key={item.label}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
            <Link href="/#downloads">Downloads</Link>
            <Link href="/contact">Contact Us</Link>
          </nav>

          <div className="nav-actions">
            <ThemeToggle />
            <a
              className="nav-download"
              href="/downloads/trade-india.apk"
              download
              title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
            >
              <Download size={14} /> Download App
            </a>
            {loading ? null : user ? (
              <>
                <Link
                  className="nav-user"
                  href="/app/dashboard"
                  title={user.email}
                  onClick={() => setOpen(false)}
                >
                  <UserRound size={15} />
                  {firstName || "Account"}
                </Link>
                <button className="account" type="button" onClick={handleLogout}>
                  <LogOut size={14} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link className="signin" href="/app">
                  <LogIn size={14} /> Sign In
                </Link>
                <Link className="account" href="/app/signup">
                  <UserPlus size={14} /> Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            className="mobile-menu"
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {open && (
          <div className="mobile-drawer">
            <Link href="/about-us" onClick={() => setOpen(false)}>
              About Us
            </Link>
            <Link href="/#products" onClick={() => setOpen(false)}>
              Products
            </Link>
            <Link href="/#downloads" onClick={() => setOpen(false)}>
              Downloads
            </Link>
            <Link href="/contact" onClick={() => setOpen(false)}>
              Contact Us
            </Link>
            {loading ? null : user ? null : (
              <div className="mobile-auth-cta">
                <Link
                  className="mobile-signup-cta"
                  href="/app/signup"
                  onClick={() => setOpen(false)}
                >
                  <UserPlus size={16} /> Sign Up
                </Link>
                <Link className="mobile-signin-cta" href="/app" onClick={() => setOpen(false)}>
                  <LogIn size={16} /> Sign In
                </Link>
              </div>
            )}
            <a
              className="mobile-download-cta"
              href="/downloads/trade-india.apk"
              download
              title="Direct APK download — not on Play Store yet. Android may warn about installing from an unknown source; that's expected."
              onClick={() => setOpen(false)}
            >
              <Download size={16} /> Download App
            </a>
            <div className="mobile-actions">
              <ThemeToggle />
              {loading ? null : user ? (
                <>
                  <Link
                    className="mobile-dashboard-link"
                    href="/app/dashboard"
                    onClick={() => setOpen(false)}
                  >
                    <LayoutDashboard size={15} /> Dashboard
                  </Link>
                  <button className="account" type="button" onClick={handleLogout}>
                    <LogOut size={14} /> Logout ({firstName || "Account"})
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
