import {
  BookOpenText,
  Boxes,
  CheckCircle2,
  Download,
  FileText,
  MousePointerClick,
  Network,
  Sparkles,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { sampleStories } from "@/lib/diagram-data";
import { Reveal } from "./Reveal";

type Feature = {
  icon: typeof Sparkles;
  tag: string;
  title: string;
  description: string;
  wide?: boolean;
  visual?: ReactNode;
};

const FEATURES: Feature[] = [
  {
    icon: Sparkles,
    tag: "AI extraction",
    title: "Messy notes in. Sharp user stories out.",
    description:
      "Paste a client call, an interview transcript, or a rough idea. Dialogram finds actors, goals, and requirements, then writes clean, structured user stories you can refine together.",
    wide: true,
    visual: (
      <div className="mt-6 rounded-xl border border-border/70 bg-background/60 p-4">
        <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          <FileText className="h-3.5 w-3.5 text-primary" />
          Generated stories
          <span className="ml-auto rounded-full bg-primary/15 px-2 py-0.5 text-primary">
            12 found
          </span>
        </div>
        <ul className="space-y-2.5">
          {sampleStories.slice(0, 3).map((story, index) => (
            <li key={index} className="flex gap-2.5 text-xs leading-5 text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{story}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    icon: Workflow,
    tag: "Use-case modeling",
    title: "See who does what, clearly.",
    description:
      "Actors, use cases, and «include» relationships laid out cleanly with shared boundary geometry — no tangled lines crossing labels.",
    visual: (
      <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-border/70 bg-background/60 px-4 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/50 text-primary">
          <span className="h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="h-px w-8 bg-primary/60" />
        <span className="rounded-full border border-primary/50 px-4 py-2 text-[11px] text-foreground">
          Place Order
        </span>
        <span className="h-px w-8 border-t border-dashed border-primary/60" />
        <span className="rounded-full border border-border px-3 py-2 text-[11px] text-muted-foreground">
          Pay
        </span>
      </div>
    ),
  },
  {
    icon: Boxes,
    tag: "Class modeling",
    title: "The data model, mapped for you.",
    description:
      "Core entities and their relationships appear alongside your stories, ready to evolve as the conversation grows.",
    visual: (
      <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/60 px-4 py-5 font-mono text-[10px]">
        {["Customer", "Order", "OrderItem"].map((label, index) => (
          <div key={label} className="flex items-center gap-2">
            <span className="rounded border border-primary/40 bg-card px-2.5 py-2 text-foreground">
              {label}
            </span>
            {index < 2 && <span className="text-primary">──</span>}
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: MousePointerClick,
    tag: "Visual editor",
    title: "Click, drag, rename, save.",
    description:
      "Every generated diagram opens in a React Flow editor. Move nodes, fine-tune labels, and save changes straight to your chat.",
  },
  {
    icon: Download,
    tag: "Clean exports",
    title: "Presentation-ready SVGs.",
    description:
      "Export the exact diagram you edited as a crisp vector file for docs, slides, or handoffs — previews and exports stay identical.",
  },
  {
    icon: BookOpenText,
    tag: "Knowledge-aware",
    title: "Bring your own documents.",
    description:
      "Upload PDFs and books to your private library. Dialogram uses them as context when answering questions and shaping your models.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative scroll-mt-24 py-20 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            <Network className="h-3.5 w-3.5" />
            Everything in one studio
          </div>
          <h2 className="mt-5 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            From words to <span className="landing-gradient-text">working diagrams</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            No more bouncing between notes, whiteboards, and drawing tools. Dialogram keeps the
            conversation, the stories, and the UML in one place.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal
                key={feature.title}
                delay={(index % 3) * 90}
                className={feature.wide ? "lg:col-span-2" : ""}
              >
                <article className="landing-card group relative flex h-full flex-col overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_48px_color-mix(in_oklch,var(--primary)_12%,transparent)] sm:p-7">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="mt-6 font-serif text-xl font-semibold leading-snug">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {feature.description}
                  </p>
                  {feature.visual}
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
