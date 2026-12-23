import { Link } from "@tanstack/react-router";
import { ArrowUp, ArrowUpRight, Mail } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { StudioLink } from "./StudioLink";

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "FAQ", href: "#faq" },
      { label: "Open studio", to: "/studio" as const },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "API docs", href: "http://localhost:8000/docs", external: true },
      { label: "Health check", href: "/api/health" },
      { label: "Back to top", href: "#top" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", to: "/login" as const },
      { label: "Create account", to: "/login" as const },
      { label: "Your workspace", to: "/studio" as const },
    ],
  },
];

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-border/70 bg-sidebar/50">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Dialogram home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-primary">
                <LogoMark className="h-6 w-6" />
              </span>
              <span className="font-serif text-xl font-semibold tracking-tight">Dialogram</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
              Turn client interviews and project notes into user stories, use-case diagrams, and
              class diagrams — with a visual editor built right in.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="landing-pulse-soft h-2 w-2 rounded-full bg-primary" />
              Studio online · Requirements, visually
            </div>
            <a
              href="mailto:hello@dialogram.app"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-2 text-xs text-muted-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
            >
              <Mail className="h-3.5 w-3.5" />
              Get in touch
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground">
                  {column.title}
                </h3>
                <ul className="mt-5 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {"to" in link ? (
                        link.to === "/studio" ? (
                          <StudioLink className="text-sm text-muted-foreground transition-colors hover:text-primary">
                            {link.label}
                          </StudioLink>
                        ) : (
                          <Link
                            to={link.to}
                            className="text-sm text-muted-foreground transition-colors hover:text-primary"
                          >
                            {link.label}
                          </Link>
                        )
                      ) : (
                        <a
                          href={link.href}
                          target={"external" in link && link.external ? "_blank" : undefined}
                          rel={"external" in link && link.external ? "noreferrer" : undefined}
                          className="text-sm text-muted-foreground transition-colors hover:text-primary"
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-7 text-xs text-muted-foreground sm:flex-row">
          <p>© {year} Dialogram. Built for teams who think in systems.</p>
          <a
            href="#top"
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 transition-colors hover:border-primary/40 hover:text-primary"
          >
            Back to top
            <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
