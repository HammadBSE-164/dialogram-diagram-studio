import type { DiagramData } from "@/lib/diagram-data";

export type TranscriptAnalysis = {
  summary: string;
  stories: string[];
  attention: string[];
  actor_count: number;
  diagrams: { usecase: DiagramData; class: DiagramData };
};

export type User = { id: string; email: string; display_name: string };

export type Chat = {
  id: string;
  user_id: string;
  title: string;
  summary: string;
  transcript: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type MessagePayload = {
  summary?: string;
  stories?: string[];
  attention?: string[];
  actor_count?: number;
  diagrams?: { usecase: DiagramData; class: DiagramData } | null;
  sources?: { source: string; location: string }[];
};

export type ChatMessage = {
  id: string;
  chat_id: string;
  user_id: string;
  role: "user" | "assistant" | "error";
  content: string;
  payload: MessagePayload;
  created_at: string;
};

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, _retried = false): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (response.status === 401 && !_retried && !path.startsWith("/api/auth/")) {
    const refreshed = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
    if (refreshed.ok) return apiFetch<T>(path, init, true);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body && typeof body === "object" && "detail" in body ? (body as { detail: unknown }).detail : null;
    const message =
      typeof detail === "string"
        ? detail
        : detail && typeof detail === "object" && "detail" in detail && typeof (detail as { detail: unknown }).detail === "string"
          ? String((detail as { detail: string }).detail)
          : `Request failed (${response.status})`;
    throw new ApiError(response.status, message, body);
  }
  return body as T;
}

export async function analyzeTranscript(text: string, language: string, output: string) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language, output }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null;
    throw new Error(body?.detail || `Analysis failed (${response.status})`);
  }
  return response.json() as Promise<TranscriptAnalysis>;
}

// Auth
export const getMe = () => apiFetch<{ user: User }>("/api/auth/me");
export const refreshSession = () => apiFetch<{ user: User }>("/api/auth/refresh", { method: "POST" });
export const logout = () => apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
export const signup = (email: string, password: string, display_name = "") =>
  apiFetch<{ user: User }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, display_name }),
  });
export const login = (email: string, password: string) =>
  apiFetch<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

// Chats
export const listChats = (q = "") => apiFetch<{ chats: Chat[] }>(`/api/chats${q ? `?q=${encodeURIComponent(q)}` : ""}`);
export const createChat = (title = "New chat") =>
  apiFetch<{ chat: Chat }>("/api/chats", { method: "POST", body: JSON.stringify({ title }) });
export const getChat = (chatId: string) => apiFetch<{ chat: Chat; messages: ChatMessage[] }>(`/api/chats/${chatId}`);
export const renameChat = (chatId: string, title: string) =>
  apiFetch<{ chat: Chat }>(`/api/chats/${chatId}`, { method: "PATCH", body: JSON.stringify({ title }) });
export const deleteChat = (chatId: string) =>
  apiFetch<{ ok: boolean }>(`/api/chats/${chatId}`, { method: "DELETE" });
export const sendMessage = (chatId: string | null, content: string) =>
  apiFetch<{ chat: Chat; user_message: ChatMessage; assistant_message: ChatMessage }>("/api/chats/messages", {
    method: "POST",
    body: JSON.stringify({ chat_id: chatId, content }),
  });
export const saveMessageDiagram = (
  chatId: string,
  messageId: string,
  kind: "usecase" | "class",
  data: DiagramData,
) =>
  apiFetch<{ payload: MessagePayload }>(`/api/chats/${chatId}/messages/${messageId}/diagrams/${kind}`, {
    method: "PATCH",
    body: JSON.stringify({ data }),
  });
