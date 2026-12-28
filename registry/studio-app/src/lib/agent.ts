/**
 * Orion: the project agent behind the side panel, resolved by name (AGENT_NAME in lib/app.ts) at runtime.
 *
 * Transport: POST /agent-chat/{chat_id}/ask streams newline-delimited JSON while the agent works —
 *   {type:"question", question_id}  first
 *   {type:"tool_call", tool_name}   the agent runs a query
 *   {type:"text", delta}            answer text, incrementally
 *   {type:"status", status, error}  last
 * Unknown event types are ignored.
 */
import { apiFetch, projectId } from "@/lib/datazone";
import { AGENT_NAME } from "@/lib/app";
import { apiFetchRaw } from "@/lib/stream";

type Page<T> = { items: T[]; total_count: number };

let agentIdPromise: Promise<string | null> | undefined;

/** The agent id, or null when no agent with that name exists in the project (resolved once; retried on failure). */
export function findAgent(): Promise<string | null> {
  agentIdPromise ??= apiFetch<Page<{ id: string; name: string }>>(
    `/agent/list?filters=${encodeURIComponent(`[name][$eq]:${AGENT_NAME}`)}&filters=${encodeURIComponent(`[project.$id][$eq]:${projectId}`)}`,
  ).then((response) => {
    const hit = response.items.find((a) => a.name === AGENT_NAME) ?? response.items[0];
    if (!hit) agentIdPromise = undefined;
    return hit?.id ?? null;
  });
  agentIdPromise.catch(() => (agentIdPromise = undefined));
  return agentIdPromise;
}

export async function createChat(agentId: string): Promise<string> {
  const chat = await apiFetch<{ id?: string; _id?: string }>("/agent-chat/create", {
    method: "POST",
    body: JSON.stringify({ agent: { id: agentId, collection: "agent" } }),
  });
  const id = chat.id ?? chat._id;
  if (!id) throw new Error("agent-chat/create returned no chat id");
  return id;
}

export async function stopQuestion(questionId: string): Promise<void> {
  try {
    await apiFetch(`/agent-chat/stop-question/${encodeURIComponent(questionId)}`, { method: "POST" });
  } catch {
    /* the stream may already have finished */
  }
}

/** Removes the platform's own citation links and chart placeholders that only its chat UI can resolve. */
export function cleanAnswer(text: string): string {
  return text
    .replace(/```chart[\s\S]*?(```|$)/g, "")
    .replace(/\s*\[\d+\]\(\/oai\/[^)]*\)/g, "")
    .replace(/\s*\d{1,2}\s*\(\/oai\/[^)]*\)/g, "")
    // a bare source number the model sometimes appends after a sentence ("… incelenmeli. 1")
    .replace(/([.!?)])[ \t]+\d{1,2}[ \t]*(?=\n|$)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type AskEvent =
  | { type: "question"; questionId: string }
  | { type: "tool_call"; toolName: string }
  | { type: "text"; text: string }
  | { type: "status"; status: string; error: string | null };

/** One NDJSON line → an event (null for blank, partial or unknown lines). Pure; tested. */
export function parseEvent(line: string): AskEvent | null {
  if (!line.trim()) return null;
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(line);
  } catch {
    return null;
  }
  switch (raw.type) {
    case "question":
      return { type: "question", questionId: String(raw.question_id ?? (raw.question as { id?: string } | undefined)?.id ?? "") };
    case "tool_call":
      return { type: "tool_call", toolName: String(raw.tool_name ?? "") };
    case "text":
      return { type: "text", text: typeof raw.delta === "string" ? raw.delta : typeof raw.content === "string" ? raw.content : "" };
    case "status":
      return { type: "status", status: String(raw.status ?? "ERROR"), error: (raw.error as string | null) ?? null };
    default:
      return null;
  }
}

export interface AskResult {
  questionId: string | null;
  status: "SUCCESS" | "ERROR" | "ABORTED";
  error: string | null;
  text: string;
}

/** Ask one question and stream the answer; aborting the signal stops the question server-side too. */
export async function ask(chatId: string, content: string, { onEvent, signal }: { onEvent?: (e: AskEvent) => void; signal?: AbortSignal } = {}): Promise<AskResult> {
  const result: AskResult = { questionId: null, status: "SUCCESS", error: null, text: "" };
  let response: Response;
  try {
    response = await apiFetchRaw(`/agent-chat/${encodeURIComponent(chatId)}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/plain, application/x-ndjson" },
      body: JSON.stringify({ content, upload_ids: [] }),
      signal,
    });
  } catch (problem) {
    if ((problem as Error)?.name === "AbortError") return { ...result, status: "ABORTED" };
    throw problem;
  }
  const onAbort = () => {
    if (result.questionId) void stopQuestion(result.questionId);
  };
  signal?.addEventListener("abort", onAbort);
  const handle = (line: string) => {
    const event = parseEvent(line);
    if (!event) return;
    if (event.type === "question") result.questionId = event.questionId || null;
    if (event.type === "text") result.text += event.text;
    if (event.type === "status") {
      result.status = event.status === "SUCCESS" ? "SUCCESS" : "ERROR";
      result.error = event.error;
    }
    onEvent?.(event);
  };
  try {
    if (response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl = buffer.indexOf("\n");
        while (nl >= 0) {
          handle(buffer.slice(0, nl));
          buffer = buffer.slice(nl + 1);
          nl = buffer.indexOf("\n");
        }
      }
      handle(buffer + decoder.decode());
    } else {
      (await response.text()).split("\n").forEach(handle);
    }
  } catch (problem) {
    if ((problem as Error)?.name === "AbortError" || signal?.aborted) return { ...result, status: "ABORTED", text: cleanAnswer(result.text) };
    throw problem;
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
  return { ...result, text: cleanAnswer(result.text) };
}
