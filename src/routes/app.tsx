import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, FileText, ArrowRight, UserCircle2, Settings } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/Logo";
import { useProject } from "@/components/ProjectContext";
import { Button } from "@/components/ui/button";
import { analyzeTranscript } from "@/lib/api";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Workspace — Dialogram" },
      { name: "description", content: "Paste a conversation and let Dialogram draw the system." },
      { property: "og:title", content: "Dialogram Workspace" },
      { property: "og:description", content: "Paste the conversation. We'll draw the system." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Workspace,
});

const SAMPLE = `CLIENT 00:01 So, we're building a campus food delivery app for our university.
CLIENT 00:12 Students should be able to order food from nearby restaurants and get it delivered to their dorms or common areas.
ANALYST 00:28 Mostly students, but we also want to support faculty and staff.
CLIENT 00:42 It should be fast, reliable and easy to use especially during busy hours.`;

type Project = { id: number; name: string; time: string; text: string };

function Workspace() {
  const navigate = useNavigate();
  const { transcript, setTranscript, setAnalysis } = useProject();
  const [projects, setProjects] = useState<Project[]>([{ id: 1, name: "Campus Food Delivery - Interview 2", time: "2:14 PM", text: SAMPLE }]);
  const [active, setActive] = useState<number | null>(1);
  const [q, setQ] = useState("");
  const [text, setText] = useState(transcript);
  const lang = "English";
  const out = "Stories - Use Case";
  const [submitting, setSubmitting] = useState(false);

  const newProject = () => {
    const p = { id: Date.now(), name: `Untitled project ${projects.length + 1}`, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), text: "" };
    setProjects([p, ...projects]); setActive(p.id); setText(""); setTranscript("");
  };
  const submit = async () => {
    if (!text.trim()) { toast.error("Paste a transcript first"); return; }
    setSubmitting(true);
    try {
      const analysis = await analyzeTranscript(text, lang, out);
      setTranscript(text);
      setAnalysis(analysis);
      navigate({ to: '/results' });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not analyze transcript");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4">
        <Link to="/" className="flex items-center gap-3 px-1"><LogoMark className="h-9 w-9" /><span className="font-serif text-2xl">Dialogram</span></Link>
        <button onClick={newProject} className="mt-6 flex items-center justify-center gap-2 rounded bg-primary py-2.5 text-sm text-primary-foreground hover:bg-primary/90"><Plus className="h-4 w-4" />New project</button>
        <label className="mt-4 flex items-center gap-2 rounded border border-border px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects..." className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground" />
        </label>
        <p className="mt-5 text-xs text-muted-foreground">Today</p>
        <div className="mt-2 space-y-1 overflow-y-auto">
          {projects.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).map((p) => (
            <button key={p.id} onClick={() => { setActive(p.id); setText(p.text); }} className={`flex w-full gap-3 rounded p-2.5 text-left ${active === p.id ? "bg-accent" : "hover:bg-muted"}`}>
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <span><span className="block text-xs">{p.name}</span><span className="font-mono text-[10px] text-muted-foreground">{p.time}</span></span>
            </button>
          ))}
        </div>
        <div className="mt-auto space-y-3 border-t border-border pt-4">
          <button onClick={() => toast("Account: Free plan")} className="flex items-center gap-3 px-2 text-left"><UserCircle2 className="h-7 w-7" /><span><span className="block text-xs">Dialogram</span><span className="font-mono text-[10px] text-muted-foreground">Free plan</span></span></button>
          <button onClick={() => toast("Settings coming soon")} className="flex items-center gap-3 px-2 text-xs"><Settings className="h-5 w-5" />Settings</button>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center px-8 pt-28">
        <h1 className="text-center font-serif text-4xl font-semibold leading-tight md:text-5xl">Paste the conversation.<br />We'll draw the system.</h1>
        <div className="mt-10 w-full max-w-3xl rounded-lg border border-border bg-card">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Paste an interview transcript, type notes, or press the mic and just talk..." className="w-full resize-none bg-transparent px-3 py-3 font-mono text-sm leading-7 outline-none placeholder:text-muted-foreground" />
          <div className="flex justify-end border-t border-border p-2">
            <Button onClick={submit} disabled={submitting} aria-label="Convert transcript" size="icon" className="rounded-full"><ArrowRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </main>
    </div>
  );
}
