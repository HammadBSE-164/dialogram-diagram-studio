import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Download, FileText, LogOut, Menu, Pencil, Plus, Search, Workflow, X } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/Logo";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/ui/button";
import { DiagramPreview } from "@/components/DiagramPreview";
import { DiagramEditor, downloadDiagram } from "@/components/DiagramEditor";
import { ApiError, deleteChat, getChat, listChats, saveMessageDiagram, sendMessage, type Chat, type ChatMessage } from "@/lib/api";
import type { DiagramData, DiagramKind } from "@/lib/diagram-data";
import { hasMeaningfulText } from "@/lib/message-validation";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Studio — Dialogram" },
      { name: "description", content: "Turn client interviews into user stories and UML diagrams in the Dialogram studio." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) =>
    typeof search["chat"] === "string" ? { chat: search["chat"] } : {},
  component: ChatHome,
});

const SUGGESTIONS = [
  "We run a campus food delivery app. Students order from cafeterias, staff prepare orders, and riders deliver them.",
  "Describe the actors and use cases for an online library booking system.",
  "Help me turn these interview notes into user stories and a class diagram.",
];

function ChatHome() {
  const navigate = useNavigate();
  const { user, logout: clearAuth } = useAuth();
  const { chat: activeChatId } = Route.useSearch();
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [editor, setEditor] = useState<{ kind: DiagramKind; messageId: string; data: DiagramData } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listChats()
      .then(result => setChats(result.chats))
      .catch(error => toast.error(error instanceof Error ? error.message : "Could not load chats"));
  }, []);

  useEffect(() => {
    if (!activeChatId) {
      setActiveChat(null);
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingChat(true);
    getChat(activeChatId)
      .then(result => {
        if (active) {
          setActiveChat(result.chat);
          setMessages(result.messages);
        }
      })
      .catch(error => {
        if (active && error instanceof ApiError && error.status === 404) {
          toast.error("Chat not found");
          navigate({ to: "/studio", search: {}, replace: true });
        } else if (active) {
          toast.error(error instanceof Error ? error.message : "Could not load chat");
        }
      })
      .finally(() => {
        if (active) setLoadingChat(false);
      });
    return () => { active = false; };
  }, [activeChatId, navigate]);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, sending]);

  const upsertChat = (chat: Chat) =>
    setChats(previous => [chat, ...previous.filter(item => item.id !== chat.id)]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at)));

  const startNewProject = () => {
    setActiveChat(null);
    setMessages([]);
    setText("");
    setPendingMessage(null);
    setMobileSidebar(false);
    navigate({ to: "/studio", search: {} });
    textareaRef.current?.focus();
  };

  const openChat = (chatId: string) => {
    setMobileSidebar(false);
    navigate({ to: "/studio", search: { chat: chatId } });
  };

  const sendContent = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || sending) return;
    if (!hasMeaningfulText(trimmed)) {
      toast.error("Add a few words so Dialogram knows what to map.");
      return;
    }
    setSending(true);
    setPendingMessage(trimmed);
    setText("");
    try {
      const result = await sendMessage(activeChatId ?? null, trimmed);
      setActiveChat(result.chat);
      upsertChat(result.chat);
      setMessages(previous => [...previous, result.user_message, result.assistant_message]);
      if (!activeChatId) navigate({ to: "/studio", search: { chat: result.chat.id }, replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 502 && error.data && typeof error.data === "object" && "detail" in error.data) {
        const detail = (error.data as { detail?: { chat?: Chat; user_message?: ChatMessage; error_message?: ChatMessage } }).detail;
        if (detail?.chat) {
          setActiveChat(detail.chat);
          upsertChat(detail.chat);
          if (!activeChatId) navigate({ to: "/studio", search: { chat: detail.chat.id }, replace: true });
        }
        if (detail?.user_message || detail?.error_message) {
          setMessages(previous => [
            ...previous,
            ...(detail.user_message ? [detail.user_message] : []),
            ...(detail.error_message ? [detail.error_message] : []),
          ]);
          return;
        }
      }
      setText(trimmed);
      toast.error(error instanceof Error ? error.message : "Could not send message");
    } finally {
      setSending(false);
      setPendingMessage(null);
    }
  };

  const signOut = async () => {
    // Leave the protected route first so AuthGate doesn't bounce to /login,
    // then revoke the backend session and clear the local auth state.
    navigate({ to: "/", replace: true });
    await clearAuth();
  };

  const removeChat = async (chatId: string) => {
    try {
      await deleteChat(chatId);
      setChats(previous => previous.filter(item => item.id !== chatId));
      if (activeChatId === chatId) startNewProject();
      toast.success("Chat deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete chat");
    }
  };

  const persistDiagram = async (kind: DiagramKind, data: DiagramData) => {
    if (!editor) return;
    try {
      if (!activeChatId) return;
      const { payload } = await saveMessageDiagram(activeChatId, editor.messageId, kind, data);
      // Payload is stored on the assistant message; update local state from the saved payload.
      setMessages(previous => previous.map(m => m.id === editor.messageId ? { ...m, payload } : m));
      toast.success("Diagram saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save diagram");
    }
  };

  const filteredChats = chats.filter(chat =>
    (chat.title + " " + chat.summary).toLowerCase().includes(query.toLowerCase())
  );

  const sidebar = (
    <aside className="chat-sidebar flex h-full w-72 shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar p-4">
      <LinkBrand />
      <Button className="mt-6 w-full shrink-0 justify-start gap-3" onClick={startNewProject}>
        <Plus className="h-4 w-4" />New project
      </Button>
      <label className="mt-4 flex shrink-0 items-center gap-2 rounded-md border border-border px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input aria-label="Search chats" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search chats..." className="min-w-0 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground" />
      </label>
      <div className="mt-7 min-h-0 flex-1 overflow-auto">
        <p className="mb-2 px-3 text-xs font-medium text-muted-foreground">Recent</p>
        {filteredChats.length ? filteredChats.map(chat => (
          <div key={chat.id} className="group relative">
            <button
              type="button"
              onClick={() => openChat(chat.id)}
              className={`flex w-full flex-col gap-0.5 rounded-md px-3 py-2.5 text-left text-sm hover:bg-accent ${activeChatId === chat.id ? "bg-accent" : ""}`}
            >
              <span className="min-w-0 truncate pr-5">{chat.title}</span>
              {chat.summary && <span className="min-w-0 truncate text-[11px] text-muted-foreground">{chat.summary}</span>}
            </button>
            <button
              type="button"
              aria-label={`Delete ${chat.title}`}
              onClick={() => removeChat(chat.id)}
              className="absolute right-1 top-2 hidden rounded p-1 text-muted-foreground hover:text-destructive group-hover:block"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )) : <p className="px-3 py-2 text-xs text-muted-foreground">{query ? "No matching chats" : "No chats yet"}</p>}
      </div>
      <div className="mt-auto shrink-0 border-t border-border pt-4">
        <p className="truncate px-3 text-xs text-muted-foreground">{user?.display_name || user?.email}</p>
        <Button variant="ghost" className="mt-2 h-auto w-full justify-start gap-3 px-3 py-2 text-sm" onClick={signOut}>
          <LogOut className="h-4 w-4" />Sign out
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-background text-foreground">
      <div className="hidden h-full lg:flex">{sidebar}</div>
      {mobileSidebar && (
        <div className="fixed inset-0 z-30 flex lg:hidden">
          <div className="absolute inset-0 bg-background/80" onClick={() => setMobileSidebar(false)} />
          <div className="relative z-10 flex h-full">{sidebar}</div>
        </div>
      )}

      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4 lg:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open sidebar" onClick={() => setMobileSidebar(true)}><Menu /></Button>
          <Link to="/" className="flex items-center gap-2 lg:hidden" aria-label="Dialogram home"><LogoMark className="h-7 w-7" /><span className="font-serif text-lg font-semibold">Dialogram</span></Link>
          <span className="min-w-0 truncate text-sm font-medium" title={activeChat?.title || "New chat"}>{activeChat?.title || "New chat"}</span>
          <Button variant="outline" size="sm" className="ml-auto gap-2" onClick={startNewProject}><Plus className="h-4 w-4" />New project</Button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {activeChatId && loadingChat && messages.length === 0 && !pendingMessage ? (
            <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-muted-foreground">Loading chat...</div>
          ) : messages.length === 0 && !pendingMessage ? (
            <section className="flex min-h-0 flex-1 flex-col overflow-auto px-5 pb-8 text-center">
              <div className="m-auto flex w-full max-w-2xl flex-col items-center">
                <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">What would you like to map today?</h1>
                <p className="mt-3 max-w-lg text-sm text-muted-foreground">
                  Paste an interview, describe a system, or ask a question. Dialogram answers in chat and builds stories and diagrams as you go.
                </p>
                <div className="mt-7 flex w-full flex-col gap-2 text-left">
                  {SUGGESTIONS.map(suggestion => (
                    <button key={suggestion} type="button" onClick={() => { setText(suggestion); textareaRef.current?.focus(); }} className="flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3 text-left text-xs text-muted-foreground hover:bg-accent">
                      <Workflow className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ) : (
            <div ref={messagesScrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-6">
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
                {messages.map(message => <MessageRow
                  key={message.id}
                  message={message}
                  chatTitle={activeChat?.title || "Chat"}
                  onRetry={message.role === "error" ? () => {
                    const index = messages.findIndex(m => m.id === message.id);
                    const previousUser = [...messages.slice(0, index)].reverse().find(m => m.role === "user");
                    if (previousUser) sendContent(previousUser.content);
                  } : undefined}
                  onEditDiagram={(kind, data) => setEditor({ kind, messageId: message.id, data })}
                />)}
                {pendingMessage && (
                  <div className="flex flex-col gap-5" role="status" aria-live="polite">
                    <div className="ml-auto min-w-0 max-w-[85%] break-words rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm leading-6 whitespace-pre-wrap">{pendingMessage}</div>
                    <div className="flex items-start gap-3">
                      <LogoMark className="mt-0.5 h-8 w-8 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1 rounded-lg border border-border bg-card px-4 py-3">
                        <div className="flex items-center gap-2 text-xs font-medium">
                          Dialogram is thinking
                          <span className="flex items-center gap-1">
                            {[0, 150, 300].map(delay => (
                              <span key={delay} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${delay}ms` }} />
                            ))}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">Drafting user stories and UML diagrams...</p>
                        <div className="mt-3 space-y-2" aria-hidden>
                          <div className="h-2 w-3/4 animate-pulse rounded bg-muted" />
                          <div className="h-2 w-1/2 animate-pulse rounded bg-muted" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <form
            onSubmit={event => { event.preventDefault(); sendContent(text); }}
            className="shrink-0 border-t border-border bg-background px-5 pb-5 pt-3"
          >
            <div className="mx-auto w-full max-w-3xl rounded-lg border border-border bg-card p-3">
              <textarea
                ref={textareaRef}
                aria-label="Message"
                value={text}
                onChange={event => setText(event.target.value)}
                onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendContent(text); } }}
                rows={2}
                placeholder="Paste a client interview or ask about your system..."
                className="max-h-40 min-h-14 w-full resize-none overflow-auto bg-transparent px-2 py-1 text-sm leading-6 outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                <span className="text-xs text-muted-foreground">Stories · Use-case · Class diagrams</span>
                <Button type="submit" size="icon" disabled={sending || !text.trim()} aria-label="Send message" className="shrink-0 rounded-full">
                  <ArrowUp className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {editor && <DiagramEditor
        key={`${editor.messageId}-${editor.kind}`}
        kind={editor.kind}
        data={editor.data}
        description={activeChat?.title || "Chat diagram"}
        onClose={() => setEditor(null)}
        onSave={persistDiagram}
      />}
    </div>
  );
}

function LinkBrand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-3 px-1 py-1.5" aria-label="Dialogram home">
      <LogoMark className="h-8 w-8" />
      <span className="font-serif text-xl font-semibold">Dialogram</span>
    </Link>
  );
}

function MessageRow({ message, chatTitle, onRetry, onEditDiagram }: {
  message: ChatMessage;
  chatTitle: string;
  onRetry?: (() => void) | undefined;
  onEditDiagram: (kind: DiagramKind, data: DiagramData) => void;
}) {
  if (message.role === "user") {
    return <div className="ml-auto min-w-0 max-w-[85%] break-words rounded-lg border border-primary/40 bg-accent px-4 py-3 text-sm leading-6 whitespace-pre-wrap">{message.content}</div>;
  }
  if (message.role === "error") {
    return (
      <div className="min-w-0 rounded-lg border border-destructive/50 bg-card px-4 py-3 text-sm text-destructive">
        <p className="break-words whitespace-pre-wrap">{message.content}</p>
        {onRetry && <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Retry</Button>}
      </div>
    );
  }
  const payload = message.payload || {};
  const diagrams = payload.diagrams;
  return (
    <div className="flex items-start gap-3">
      <LogoMark className="mt-0.5 h-8 w-8 shrink-0" />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="break-words text-sm leading-6 whitespace-pre-wrap">{message.content}</p>
        {(payload.stories?.length || payload.attention?.length || payload.summary) && (
          <section className="min-w-0 rounded-lg border border-border bg-card px-4 py-3">
            {payload.summary && <p className="text-xs font-semibold">Summary</p>}
            {payload.summary && <p className="mt-1 break-words text-xs text-muted-foreground">{payload.summary}</p>}
            {payload.stories?.length ? (
              <div className="mt-3">
                <p className="text-xs font-semibold">User stories</p>
                <ul className="mt-1 space-y-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
                  {payload.stories.map((story, index) => <li key={index} className="flex min-w-0 gap-2"><span className="text-primary">•</span><span className="min-w-0 break-words">{story}</span></li>)}
                </ul>
              </div>
            ) : null}
            {payload.attention?.length ? (
              <div className="mt-3">
                <p className="text-xs font-semibold">Need your attention</p>
                <ul className="mt-1 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                  {payload.attention.map((item, index) => <li key={index} className="break-words">{item}</li>)}
                </ul>
              </div>
            ) : null}
          </section>
        )}
        {diagrams && (["usecase", "class"] as const).map(kind => {
          const data = diagrams[kind];
          if (!data?.nodes?.length) return null;
          return (
            <section key={kind} className="min-w-0 rounded-lg border border-border bg-card px-3 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold"><FileText className="h-4 w-4 text-muted-foreground" />{kind === "usecase" ? "Use-case diagram" : "Class diagram"}</div>
              <div className="mt-2 min-w-0"><DiagramPreview data={data} /></div>
              <div className="mt-1 flex justify-end gap-2">
                <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] text-primary" onClick={() => onEditDiagram(kind, data)}><Pencil />Edit diagram</Button>
                <Button variant="outline" size="sm" className="h-7 border-primary/50 px-2 text-[11px] text-primary" onClick={() => downloadDiagram(data)}><Download />SVG</Button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
