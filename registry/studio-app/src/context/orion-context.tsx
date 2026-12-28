/**
 * Orion, the app-wide assistant panel (a Datazone agent chat, streamed).
 * Pages open it with `useOrion().ask({ question, context, label })`: the question is sent at once, and `context`
 * (the facts already on screen, as text) travels with every question so Orion answers from them.
 * `setOpen(true)` opens it empty. Orion reads and explains; it never writes data.
 */
import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";

import { ask, AskEvent, createChat, findAgent } from "@/lib/agent";

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  tools: number;
  status: "streaming" | "done" | "error" | "aborted";
  error?: string;
}

export type AgentState = "unknown" | "loading" | "ready" | "missing" | "error";

/** A question a page hands to Orion. `label` is what the context chip shows ("Bulgu F-0142"). */
export interface OrionRequest {
  question: string;
  context?: string;
  label?: string;
}

interface OrionValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  messages: ChatMessage[];
  busy: boolean;
  agentState: AgentState;
  agentError: string | null;
  context: { text: string; label: string } | null;
  clearContext: () => void;
  send: (question: string, context?: string) => Promise<void>;
  ask: (request: OrionRequest) => void;
  stop: () => void;
  reset: () => void;
  ensureAgent: () => Promise<string | null>;
}

const Ctx = createContext<OrionValue | null>(null);

/** `defaultContext`: one line every question carries when the page gave none (scope, period, language). */
export function OrionProvider({ defaultContext = "", children }: { defaultContext?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [agentState, setAgentState] = useState<AgentState>("unknown");
  const [agentError, setAgentError] = useState<string | null>(null);
  const [context, setContext] = useState<{ text: string; label: string } | null>(null);
  const session = useRef<{ agentId: string; chatId: string | null } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const busyRef = useRef(false);

  const ensureAgent = useCallback(async () => {
    if (session.current) return session.current.agentId;
    setAgentState("loading");
    try {
      const id = await findAgent();
      if (!id) {
        setAgentState("missing");
        return null;
      }
      session.current = { agentId: id, chatId: null };
      setAgentState("ready");
      return id;
    } catch (problem) {
      setAgentState("error");
      setAgentError(problem instanceof Error ? problem.message : String(problem));
      return null;
    }
  }, []);

  const patch = (id: number, fn: (m: ChatMessage) => ChatMessage) => setMessages((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));

  const send = useCallback(
    async (question: string, ctxOverride?: string) => {
      const text = question.trim();
      if (!text || busyRef.current) return;
      if (!(await ensureAgent()) || !session.current) return;
      const s = session.current;
      const userId = nextId.current++;
      const botId = nextId.current++;
      setMessages((ms) => [...ms, { id: userId, role: "user", text, tools: 0, status: "done" }, { id: botId, role: "assistant", text: "", tools: 0, status: "streaming" }]);
      setBusy(true);
      busyRef.current = true;
      const controller = new AbortController();
      abort.current = controller;
      try {
        if (!s.chatId) s.chatId = await createChat(s.agentId);
        const hidden = ctxOverride ?? context?.text ?? defaultContext;
        const content = hidden ? `${hidden}\n${text}` : text;
        const result = await ask(s.chatId, content, {
          signal: controller.signal,
          onEvent: (e: AskEvent) => {
            if (e.type === "tool_call") patch(botId, (m) => ({ ...m, tools: m.tools + 1 }));
            if (e.type === "text" && e.text) patch(botId, (m) => ({ ...m, text: m.text + e.text }));
          },
        });
        patch(botId, (m) => ({
          ...m,
          text: result.text || m.text,
          status: result.status === "SUCCESS" ? "done" : result.status === "ABORTED" ? "aborted" : "error",
          error: result.error ?? undefined,
        }));
      } catch (problem) {
        patch(botId, (m) => ({ ...m, status: "error", error: problem instanceof Error ? problem.message : String(problem) }));
      } finally {
        setBusy(false);
        busyRef.current = false;
        abort.current = null;
      }
    },
    [context, defaultContext, ensureAgent],
  );

  const reset = useCallback(() => {
    abort.current?.abort();
    if (session.current) session.current.chatId = null;
    setMessages([]);
    setContext(null);
  }, []);

  const askFresh = useCallback(
    (request: OrionRequest) => {
      abort.current?.abort();
      busyRef.current = false;
      if (session.current) session.current.chatId = null;
      setMessages([]);
      setContext(request.context ? { text: request.context, label: request.label ?? "" } : null);
      setOpen(true);
      // the new context is passed explicitly: state is not updated yet in this tick
      setTimeout(() => void send(request.question, request.context), 0);
    },
    [send],
  );

  const value = useMemo<OrionValue>(
    () => ({
      open,
      setOpen,
      messages,
      busy,
      agentState,
      agentError,
      context,
      clearContext: () => setContext(null),
      send,
      ask: askFresh,
      stop: () => abort.current?.abort(),
      reset,
      ensureAgent,
    }),
    [open, messages, busy, agentState, agentError, context, send, askFresh, reset, ensureAgent],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOrion(): OrionValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useOrion must be used inside <OrionProvider>");
  return ctx;
}
