import { ArrowRight, MessagesSquare, PenTool, Sparkles, WandSparkles } from "lucide-react";
import { Reveal } from "./Reveal";

const STEPS = [
  {
    number: "01",
    icon: MessagesSquare,
    title: "Describe your system",
    description:
      "Paste an interview, upload a spec, or just talk it out in the chat. No templates, no special syntax — write the way you already speak.",
    visual: (
      <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 text-left">
        <div className="ml-auto max-w-[90%] rounded-xl rounded-br-sm border border-primary/25 bg-primary/10 px-3 py-2 text-[11px] leading-5 text-foreground/85">
          &ldquo;We run a campus food delivery app with students, cafeterias and riders...&rdquo;
        </div>
        <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          listening for actors &amp; goals
        </div>
      </div>
    ),
  },
  {
    number: "02",
    icon: WandSparkles,
    title: "Watch it take shape",
    description:
      "Dialogram extracts user stories, drafts use-case and class diagrams, and flags anything that needs a second look in your requirements.",
    visual: (
      <div className="space-y-2 rounded-xl border border-border/70 bg-background/60 p-3.5 text-left font-mono text-[10px]">
        <div className="flex items-center gap-2 text-primary">
          <Sparkles className="h-3.5 w-3.5" /> analyzing transcript
        </div>
        <div className="text-muted-foreground">› 6 actors identified</div>
        <div className="text-muted-foreground">› 12 user stories drafted</div>
        <div className="text-muted-foreground">› 2 UML diagrams generated</div>
      </div>
    ),
  },
  {
    number: "03",
    icon: PenTool,
    title: "Refine, edit & export",
    description:
      "Ask follow-ups in chat, drag nodes around in the visual editor, and download a clean SVG whenever your model is ready to share.",
    visual: (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 p-3.5 text-left">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-primary/40 bg-card px-2.5 py-1.5 text-[10px] text-foreground">
            Actor
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-primary" />
          <span className="rounded-full border border-primary/40 bg-card px-2.5 py-1.5 text-[10px] text-foreground">
            Use case
          </span>
        </div>
        <span className="rounded-md bg-primary/15 px-2 py-1 font-mono text-[10px] text-primary">
          .svg
        </span>
      </div>
    ),
  },
];

const TICKER_ITEMS = [
  "Client interviews",
  "Product specs",
  "Requirements workshops",
  "Campus systems",
  "Healthcare workflows",
  "E-commerce platforms",
  "SaaS architecture",
  "Project proposals",
  "Onboarding docs",
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-24 overflow-hidden py-20 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[30rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,color-mix(in_oklch,var(--primary)_10%,transparent),transparent_70%)] blur-3xl"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            How it works
          </div>
          <h2 className="mt-5 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            Three steps from <span className="landing-gradient-text">talk to diagram</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Skip the blank canvas. Just explain what you&apos;re building and let the conversation
            become your documentation.
          </p>
        </Reveal>

        <div className="relative mt-16">
          <div aria-hidden className="absolute left-[12%] right-[12%] top-10 hidden h-px lg:block">
            <svg
              className="h-2 w-full overflow-visible"
              preserveAspectRatio="none"
              viewBox="0 0 1000 2"
            >
              <path
                d="M0 1 H1000"
                className="landing-flow-line"
                fill="none"
                stroke="color-mix(in oklch, var(--primary) 55%, transparent)"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.number} delay={index * 130}>
                  <div className="group relative flex h-full flex-col rounded-2xl border border-border/80 bg-card/70 p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/45 hover:shadow-[0_20px_50px_color-mix(in_oklch,var(--primary)_12%,transparent)] sm:p-7">
                    <div className="flex items-center justify-between">
                      <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/40 bg-background text-primary shadow-[0_0_28px_color-mix(in_oklch,var(--primary)_20%,transparent)] transition-transform duration-300 group-hover:scale-110">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-mono text-3xl font-semibold text-primary/25 transition-colors group-hover:text-primary/45">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-6 font-serif text-2xl font-semibold">{step.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                      {step.description}
                    </p>
                    <div className="mt-6">{step.visual}</div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        {/* Use-case ticker */}
        <Reveal delay={120} className="mt-20">
          <p className="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Built for every kind of system
          </p>
          <div className="landing-marquee relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <div className="landing-marquee-track gap-3">
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="shrink-0 rounded-full border border-border/80 bg-card/50 px-5 py-2.5 text-sm text-muted-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
