import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, ArrowUp, FileText, FolderOpen, Plus, Search, Workflow } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/Logo";
import { useProject } from "@/components/ProjectContext";
import { Button } from "@/components/ui/button";
import { analyzeTranscript } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dialogram — Talk it through. We'll draw the system." },
      { name: "description", content: "Turn client interviews into user stories, use-case diagrams, and class diagrams with Dialogram." },
      { property: "og:title", content: "Dialogram — Talk it through." },
      { property: "og:description", content: "Turn conversations into clear system diagrams." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const RECENT_PROJECT = "Campus Food Delivery - Interview 2";

function Landing() {
  const navigate = useNavigate();
  const { setTranscript, setAnalysis } = useProject();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const hasRecentProject = RECENT_PROJECT.toLowerCase().includes(query.toLowerCase());

  const startNewProject = () => {
    setTranscript("");
    setText("");
  };

  const submitTranscript = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) {
      toast.error("Paste a conversation first");
      return;
    }
    setSubmitting(true);
    try {
      const analysis = await analyzeTranscript(text.trim(), "English", "Stories - Use Case");
      setTranscript(text.trim());
      setAnalysis(analysis);
      navigate({ to: "/results" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not analyze transcript");
    } finally {
      setSubmitting(false);
    }
  };

  const projectLink = (
    <Link to="/results" className="flex min-w-0 items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm hover:bg-accent">
      <FileText className="h-4 w-4 shrink-0 text-primary" />
      <span className="min-w-0 truncate">{RECENT_PROJECT}</span>
    </Link>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden h-screen w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4 lg:flex">
        <Link to="/" className="flex items-center gap-3 px-1 py-1.5">
          <LogoMark className="h-8 w-8" />
          <span className="font-serif text-xl font-semibold">Dialogram</span>
        </Link>

        <Button asChild className="mt-6 w-full justify-start gap-3">
          <Link to="/" onClick={startNewProject}><Plus className="h-4 w-4" />New project</Link>
        </Button>

        <label className="mt-4 flex items-center gap-2 rounded-md border border-border px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search recent projects"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects..."
            className="min-w-0 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
        </label>

        <div className="mt-7">
          <p className="mb-2 px-3 text-xs font-medium text-muted-foreground">Recent</p>
          {hasRecentProject ? projectLink : <p className="px-3 py-2 text-xs text-muted-foreground">No matching projects</p>}
        </div>

        <div className="mt-auto border-t border-border pt-4">
          <p className="px-3 text-xs text-muted-foreground">Example project</p>
          <Button asChild variant="ghost" className="mt-2 h-auto w-full justify-start gap-3 px-3 py-2 text-sm">
            <Link to="/results"><FolderOpen className="h-4 w-4" />Open example results<ArrowRight className="ml-auto h-4 w-4" /></Link>
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border px-4 lg:border-0 lg:px-8">
          <Link to="/" className="flex items-center gap-2 lg:hidden">
            <LogoMark className="h-8 w-8" />
            <span className="font-serif text-xl font-semibold">Dialogram</span>
          </Link>
        </header>

        <main className="relative flex flex-1 flex-col items-center px-5 pb-6">
          <section className="flex w-full max-w-3xl flex-1 flex-col justify-center pb-14 pt-8">
            <div className="mb-7 text-center">
              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">What would you like to map today?</h1>
              <p className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
                Talk it through. We’ll draw the system.
              </p>
            </div>

            <form onSubmit={submitTranscript} className="rounded-lg border border-border bg-card p-3">
              <textarea
                aria-label="Interview transcript"
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={3}
                placeholder="Paste a client interview or project notes..."
                className="min-h-28 w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Workflow className="h-4 w-4" />Stories <span aria-hidden="true">·</span> Use-case <span aria-hidden="true">·</span> Class diagrams
                </span>
                <Button type="submit" size="icon" disabled={submitting} aria-label="Analyze transcript" className="shrink-0 rounded-full">
                  <ArrowUp className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span>User stories</span>
              <span>Use-case diagrams</span>
              <span>Class diagrams</span>
            </div>
          </section>

          <div className="w-full max-w-3xl border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Example results</p>
                  <p className="truncate text-sm">{RECENT_PROJECT}</p>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link to="/results">View results<ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}