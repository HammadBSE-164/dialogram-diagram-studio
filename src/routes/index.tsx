import { createFileRoute } from "@tanstack/react-router";
import { CtaSection } from "@/components/landing/CtaSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { useScrollProgress } from "@/components/landing/scroll-hooks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dialogram — Talk it through. We'll draw the system." },
      {
        name: "description",
        content:
          "Turn client interviews and project notes into user stories, use-case diagrams, and class diagrams with Dialogram's visual studio.",
      },
      { property: "og:title", content: "Dialogram — Talk it through. We'll draw the system." },
      {
        property: "og:description",
        content: "From conversation to user stories and UML diagrams in seconds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const progress = useScrollProgress();

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <div
        aria-hidden
        className="fixed left-0 top-0 z-[60] h-[2px] bg-gradient-to-r from-primary via-primary/80 to-primary/40 transition-[width] duration-150"
        style={{ width: `${progress * 100}%` }}
      />
      <LandingNavbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorks />
        <FaqSection />
        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
