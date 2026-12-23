import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Reveal } from "./Reveal";

export function CtaSection() {
  const { status } = useAuth();
  const authenticated = status === "authenticated";

  return (
    <section className="pb-20 pt-4 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/70 px-6 py-14 text-center shadow-[0_20px_80px_color-mix(in_oklch,var(--primary)_14%,transparent)] sm:px-12 sm:py-20">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="landing-grid absolute inset-0 opacity-60" />
              <div className="absolute -top-40 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,color-mix(in_oklch,var(--primary)_35%,transparent),transparent_70%)] blur-3xl" />
              <div className="absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,oklch(0.75_0.13_200)_22%,transparent),transparent_70%)] blur-3xl" />
            </div>

            <div className="relative">
              <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Ready when you are
              </div>
              <h2 className="mx-auto mt-6 max-w-3xl font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                Your next diagram is{" "}
                <span className="landing-gradient-text">one conversation away.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-muted-foreground">
                Open the studio, paste your notes, and watch your requirements turn into stories and
                UML — ready to edit, share, and export.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/studio"
                  className="landing-btn-shine group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground shadow-[0_12px_34px_color-mix(in_oklch,var(--primary)_45%,transparent)] transition-all duration-300 hover:-translate-y-0.5 sm:w-auto"
                >
                  {authenticated ? "Open your studio" : "Start mapping free"}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                {!authenticated && (
                  <Link
                    to="/login"
                    className="inline-flex h-12 w-full items-center justify-center rounded-full border border-border bg-background/60 px-8 text-sm font-medium backdrop-blur transition-colors hover:border-primary/50 hover:bg-accent sm:w-auto"
                  >
                    Sign in to your workspace
                  </Link>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
