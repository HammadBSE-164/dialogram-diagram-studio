import { HelpCircle, Plus } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "./Reveal";

const FAQS = [
  {
    question: "What exactly does Dialogram generate?",
    answer:
      "Every conversation produces a plain-language summary, structured user stories, a list of requirements that need your attention, and two UML views: a use-case diagram and a class diagram. All of it appears right in your chat thread.",
  },
  {
    question: "Do I need to know UML notation?",
    answer:
      "Not at all. Describe your system the way you'd explain it to a teammate — Dialogram identifies actors, use cases, entities, and relationships for you. You can always adjust labels and layout visually afterwards.",
  },
  {
    question: "Can I edit diagrams after they're generated?",
    answer:
      "Yes. Click “Edit diagram” on any generated preview to open the visual editor. Move nodes, rearrange the canvas, and save your changes back to the conversation so your workspace always stays in sync.",
  },
  {
    question: "Can I bring my own documents or transcripts?",
    answer:
      "You can upload PDFs and books into your document library. Dialogram uses those snippets as context when answering questions and shaping your diagrams, alongside anything you paste into the chat.",
  },
  {
    question: "Are my projects private and saved?",
    answer:
      "Your chats, messages, and diagram edits are tied to your account, so you can pick up where you left off across visits. Sessions use httpOnly cookies and refresh-token rotation to keep your workspace secure.",
  },
  {
    question: "Can I export my diagrams?",
    answer:
      "Yes — download any preview or edited diagram as a clean SVG. Exports use the same shared shape-boundary geometry as the previews, so lines never cut through labels or shapes.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="relative scroll-mt-24 py-20 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
      />
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <Reveal className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            <HelpCircle className="h-3.5 w-3.5" />
            FAQ
          </div>
          <h2 className="mt-5 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            Questions, <span className="landing-gradient-text">answered</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted-foreground">
            Everything you need to know before turning your next interview into a diagram.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-12">
          <Accordion type="single" collapsible defaultValue="faq-0" className="space-y-3">
            {FAQS.map((item, index) => (
              <AccordionItem
                key={item.question}
                value={`faq-${index}`}
                className="group landing-card rounded-2xl border px-5 transition-all data-[state=open]:ring-1 data-[state=open]:ring-primary/35 sm:px-6"
              >
                <AccordionTrigger className="gap-4 py-5 text-base font-medium hover:no-underline [&>svg]:hidden">
                  <span className="flex items-center gap-4 text-left">
                    <span className="font-mono text-xs text-primary/70">0{index + 1}</span>
                    <span>{item.question}</span>
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background/60 text-muted-foreground transition-all duration-300 group-data-[state=open]:rotate-45 group-data-[state=open]:border-primary/40 group-data-[state=open]:bg-primary/15 group-data-[state=open]:text-primary">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pl-8 text-sm leading-7 text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
