import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Layers3,
  MessageSquareText,
  PencilLine,
  Play,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { DiagramPreview } from "@/components/DiagramPreview";
import { sampleDiagrams, sampleStories, type DiagramKind } from "@/lib/diagram-data";
import { Reveal } from "./Reveal";

const HERO_CHIPS = [
  { icon: MessageSquareText, label: "Interview → stories" },
  { icon: Workflow, label: "Stories → UML" },
  { icon: Download, label: "Edit & export SVG" },
];

export function HeroSection() {
  const [diagramKind, setDiagramKind] = useState<DiagramKind>("usecase");

  return (
    <section className="relative overflow-hidden pb-20 pt-14 sm:pt-20 lg:pb-28">
      {/* Ambient atmosphere */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="landing-grid absolute inset-0 opacity-70" />
        <div className="absolute left-1/2 top-[-18rem] h-[42rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--primary)_24%,transparent),transparent_65%)] blur-3xl" />
        <div className="absolute right-[-10rem] top-40 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,oklch(0.72_0.13_205)_18%,transparent),transparent_70%)] blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <Reveal>
            <div className="landing-rise inline-flex items-center gap-2.5 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary">
              <span className="landing-pulse-soft h-2 w-2 rounded-full bg-primary" />
              AI-powered requirements studio
              <span className="hidden h-3 w-px bg-primary/30 sm:inline-block" />
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-primary/80 sm:inline">
                v2.0
              </span>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <h1 className="mt-7 font-serif text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Talk it through.
              <br />
              <span className="landing-gradient-text">We&apos;ll draw the system.</span>
            </h1>
          </Reveal>

          <Reveal delay={180}>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Drop in a client interview, a messy voice note, or a few rough bullets. Dialogram
              turns your conversation into user stories, use-case diagrams, and class diagrams you
              can edit and export in seconds.
            </p>
          </Reveal>

          <Reveal delay={260}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/studio"
                className="landing-btn-shine group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-[0_12px_32px_color-mix(in_oklch,var(--primary)_40%,transparent)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_color-mix(in_oklch,var(--primary)_55%,transparent)] sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                Start mapping free
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-card/60 px-7 text-sm font-medium text-foreground backdrop-blur transition-all duration-300 hover:border-primary/50 hover:bg-accent sm:w-auto"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary transition-transform duration-300 group-hover:scale-110">
                  <Play className="h-3 w-3 fill-current" />
                </span>
                See how it works
              </a>
            </div>
            <p className="mt-4 font-mono text-[11px] text-muted-foreground">
              No credit card required · Your workspace is saved automatically
            </p>
          </Reveal>

          <Reveal delay={330}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
              {HERO_CHIPS.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/50 px-3.5 py-1.5 text-xs text-muted-foreground backdrop-blur"
                >
                  <Icon className="h-3.5 w-3.5 text-primary" />
                  {label}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Interactive product preview */}
        <Reveal delay={400} className="mt-16 lg:mt-20">
          <div className="relative mx-auto max-w-6xl">
            <div
              aria-hidden
              className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--primary)_22%,transparent),transparent_70%)] blur-2xl"
            />

            <div className="landing-float-slow rounded-[1.5rem] landing-card p-2 shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
              <div className="overflow-hidden rounded-[1.15rem] border border-border/60 bg-card/95">
                {/* Window chrome */}
                <div className="flex items-center gap-3 border-b border-border/70 bg-secondary/40 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-primary/80" />
                  </div>
                  <div className="mx-auto flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-3 py-1 font-mono text-[10px] text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    dialogram.studio / campus-food-delivery
                  </div>
                  <span className="hidden items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-medium text-primary sm:inline-flex">
                    <span className="landing-pulse-soft h-1.5 w-1.5 rounded-full bg-primary" />
                    Live workspace
                  </span>
                </div>

                <div className="grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)]">
                  {/* Chat column */}
                  <div className="flex flex-col gap-4 border-b border-border/70 p-5 lg:border-b-0 lg:border-r lg:p-6">
                    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      <MessageSquareText className="h-3.5 w-3.5 text-primary" />
                      Your conversation
                    </div>
                    <div className="ml-auto max-w-[92%] rounded-2xl rounded-br-sm border border-primary/30 bg-primary/12 px-4 py-3 text-xs leading-5 text-foreground/90">
                      &ldquo;Students order from campus cafeterias, staff prepare orders, and riders
                      deliver them to dorms. Admins approve vendors.&rdquo;
                    </div>
                    <div className="rounded-2xl rounded-bl-sm border border-border bg-background/60 px-4 py-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                        <Sparkles className="h-3.5 w-3.5" />
                        Dialogram
                      </div>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        I found 6 actors, 7 use cases and drafted your user stories and UML
                        diagrams.
                      </p>
                      <ul className="mt-3 space-y-2 border-t border-border/60 pt-3">
                        {sampleStories.slice(0, 3).map((story, index) => (
                          <li
                            key={index}
                            className="flex gap-2 text-[11px] leading-5 text-muted-foreground"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="line-clamp-2">{story}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-auto flex items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-2 text-[11px] text-muted-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary landing-pulse-soft" />
                      Ask a follow-up to refine your model...
                      <ArrowRight className="ml-auto h-3.5 w-3.5 text-primary" />
                    </div>
                  </div>

                  {/* Diagram column */}
                  <div className="relative flex flex-col p-5 lg:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex rounded-full border border-border bg-background/60 p-1">
                        {(["usecase", "class"] as const).map((kind) => (
                          <button
                            key={kind}
                            type="button"
                            onClick={() => setDiagramKind(kind)}
                            className={`rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-all duration-200 ${
                              diagramKind === kind
                                ? "bg-primary text-primary-foreground shadow"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {kind === "usecase" ? "Use-case" : "Class diagram"}
                          </button>
                        ))}
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {diagramKind === "usecase" ? "8 nodes · 7 links" : "4 classes · 3 links"}
                      </span>
                    </div>

                    <div className="hero-diagram landing-dots relative mt-4 flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background/50 p-4 sm:min-h-[300px]">
                      <div key={diagramKind} className="landing-rise w-full text-primary/90">
                        <DiagramPreview data={sampleDiagrams[diagramKind]} />
                      </div>
                      <span className="absolute bottom-3 left-3 rounded-md border border-border/70 bg-card/90 px-2 py-1 font-mono text-[10px] text-muted-foreground backdrop-blur">
                        auto-layout · shared geometry
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/50 px-2.5 py-1.5">
                        <PencilLine className="h-3.5 w-3.5 text-primary" /> Edit nodes
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/50 px-2.5 py-1.5">
                        <Layers3 className="h-3.5 w-3.5 text-primary" /> Rearrange
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/50 px-2.5 py-1.5">
                        <Download className="h-3.5 w-3.5 text-primary" /> Export SVG
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating annotation cards */}
            <div className="landing-float absolute -left-4 top-1/4 hidden items-center gap-2 rounded-xl border border-primary/30 bg-card/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur xl:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>
                <span className="block font-semibold">Drafted in seconds</span>
                <span className="block text-[10px] text-muted-foreground">
                  From raw interview notes
                </span>
              </span>
            </div>
            <div className="landing-float-slow absolute -right-4 bottom-16 hidden items-center gap-2 rounded-xl border border-primary/30 bg-card/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur xl:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
              <span>
                <span className="block font-semibold">Always in sync</span>
                <span className="block text-[10px] text-muted-foreground">
                  Saved to your workspace
                </span>
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
