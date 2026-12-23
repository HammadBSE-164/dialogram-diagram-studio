import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { useAuth } from "@/components/AuthContext";
import { useScrolled } from "./scroll-hooks";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export function LandingNavbar() {
  const scrolled = useScrolled(20);
  const [menuOpen, setMenuOpen] = useState(false);
  const { status } = useAuth();
  const authenticated = status === "authenticated";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-border/70 bg-background/80 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="group flex items-center gap-3" aria-label="Dialogram home">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-primary shadow-[0_0_24px_color-mix(in_oklch,var(--primary)_28%,transparent)] transition-transform duration-300 group-hover:scale-105">
            <LogoMark className="h-6 w-6" />
            <span className="landing-pulse-soft absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl font-semibold tracking-tight">Dialogram</span>
            <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
              diagram studio
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
              <span className="absolute bottom-1 left-1/2 h-px w-0 -translate-x-1/2 bg-primary transition-all duration-300 group-hover:w-6" />
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {!authenticated && (
            <Link
              to="/login"
              className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
          )}
          <Link
            to="/studio"
            className="landing-btn-shine group inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_8px_24px_color-mix(in_oklch,var(--primary)_35%,transparent)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_color-mix(in_oklch,var(--primary)_50%,transparent)]"
          >
            {authenticated ? "Open studio" : "Start mapping"}
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-foreground md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={`overflow-hidden border-b border-border/70 bg-background/95 backdrop-blur-xl transition-all duration-300 md:hidden ${
          menuOpen ? "max-h-96 opacity-100" : "max-h-0 border-transparent opacity-0"
        }`}
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-5 py-4">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
            {!authenticated && (
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl border border-border px-3 py-2.5 text-center text-sm font-medium"
              >
                Sign in
              </Link>
            )}
            <Link
              to="/studio"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground"
            >
              {authenticated ? "Open studio" : "Start mapping"}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
