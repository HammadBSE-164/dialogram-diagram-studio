import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { status, login, signup } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") navigate({ to: "/studio", replace: true });
  }, [status, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") await login(email, password);
      else await signup(email, password, displayName);
      navigate({ to: "/studio", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-1/2 flex-col justify-between border-r border-sidebar-border bg-sidebar p-10 lg:flex">
        <LinkBrand />
        <div className="max-w-md">
          <h2 className="font-serif text-4xl font-semibold leading-tight">Talk it through. We'll draw the system.</h2>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Turn client interviews and project notes into user stories, use-case diagrams, and class diagrams. Every chat and diagram is saved to your account.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">Dialogram — Requirements, visually.</p>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><LinkBrand /></div>
          <h1 className="font-serif text-2xl font-semibold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login" ? "Sign in to continue to your chats." : "Sign up to start mapping your interviews."}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-md border border-border bg-card p-1 text-xs font-medium">
            <button type="button" onClick={() => { setMode("login"); setError(""); }} className={`rounded py-2 transition-colors ${mode === "login" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Sign in</button>
            <button type="button" onClick={() => { setMode("signup"); setError(""); }} className={`rounded py-2 transition-colors ${mode === "signup" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Sign up</button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === "signup" && (
              <label className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5">
                <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input aria-label="Display name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your name (optional)" className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </label>
            )}
            <label className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5">
              <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input aria-label="Email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </label>
            <label className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5">
              <LockKeyhole className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input aria-label="Password" type="password" required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Password"} className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </label>

            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={submitting} className="w-full justify-center gap-2">
              {submitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

function LinkBrand() {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Dialogram home">
      <LogoMark className="h-8 w-8" />
      <span className="font-serif text-xl font-semibold">Dialogram</span>
    </Link>
  );
}
