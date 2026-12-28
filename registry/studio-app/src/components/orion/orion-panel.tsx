import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Send, Sparkles, Square, X } from "lucide-react";

import { MarkdownLite } from "@/components/orion/markdown-lite";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useOrion } from "@/context/orion-context";
import { useT } from "@/lib/i18n";

/** Four questions a first-time user can click; rewrite them for the app in lib/dict.ts. */
const SUGGESTIONS = ["orion.s1", "orion.s2", "orion.s3", "orion.s4"];

/** The Orion slide-over. Teal (`ai`) marks what Orion wrote or does; everything else stays neutral. */
export function OrionPanel() {
  const t = useT();
  const a = useOrion();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (a.open && a.agentState === "unknown") void a.ensureAgent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [a.messages]);

  const unavailable = a.agentState === "missing" || a.agentState === "error";
  const submit = (q: string) => {
    if (!q.trim()) return;
    setInput("");
    void a.send(q);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(input);
    }
  };

  return (
    <Sheet open={a.open} onOpenChange={a.setOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-4 py-3">
          <div className="flex items-center gap-2 pr-8">
            <div className="flex size-8 items-center justify-center rounded-full bg-ai/15">
              <Sparkles className="size-4 text-ai" />
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-sm">{t("orion.name")}</SheetTitle>
              <SheetDescription className="text-xs">{t("orion.sub")}</SheetDescription>
            </div>
            {a.messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={a.reset}>
                <RotateCcw className="size-3.5" />
                {t("orion.new")}
              </Button>
            )}
          </div>
        </SheetHeader>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {a.agentState === "loading" && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {t("orion.loading")}
            </p>
          )}
          {a.agentState === "missing" && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
              <p className="font-medium">{t("orion.missing")}</p>
              <p className="mt-1 text-muted-foreground">{t("orion.missing_hint")}</p>
            </div>
          )}
          {a.agentState === "error" && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">
              <p className="font-medium">{t("orion.unreachable")}</p>
              <p className="mt-1 text-muted-foreground">{a.agentError}</p>
            </div>
          )}

          {a.messages.length === 0 && !unavailable && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("orion.suggested")}</p>
              {SUGGESTIONS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => submit(t(k))}
                  disabled={a.busy || a.agentState === "loading"}
                  className="block w-full rounded-lg border bg-card px-3 py-2 text-left text-sm transition-colors hover:border-ai/40 hover:bg-ai/[0.05]"
                >
                  {t(k)}
                </button>
              ))}
            </div>
          )}

          {a.messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-muted px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">{m.text}</div>
              </div>
            ) : (
              <div key={m.id} className="flex gap-2">
                <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-ai/15">
                  <Sparkles className="size-3.5 text-ai" />
                </div>
                <div className="min-w-0 flex-1 space-y-2 text-sm">
                  {m.tools > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {m.status === "streaming" && !m.text ? <Loader2 className="size-3 animate-spin" /> : <span className="size-1.5 rounded-full bg-ai" />}
                      {t("orion.queries", { n: m.tools })}
                    </span>
                  )}
                  {m.text ? (
                    <MarkdownLite text={m.text} />
                  ) : m.status === "streaming" ? (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" /> {t("orion.thinking")}
                    </p>
                  ) : null}
                  {m.status === "error" && <p className="text-destructive">{m.error ?? t("orion.failed")}</p>}
                  {m.status === "aborted" && <p className="text-xs text-muted-foreground">{t("orion.stopped")}</p>}
                </div>
              </div>
            ),
          )}
        </div>

        <div className="space-y-2 border-t p-3">
          {a.context && (
            <div className="flex items-center gap-1.5 rounded-md bg-accent px-2 py-1 text-xs text-accent-foreground">
              <span className="font-medium">{t("orion.context")}</span>
              <span className="min-w-0 flex-1 truncate">{a.context.label}</span>
              <button type="button" aria-label={t("orion.clear_context")} onClick={a.clearContext} className="rounded p-0.5 hover:bg-background/60">
                <X className="size-3" />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder={unavailable ? t("orion.unavailable") : t("orion.placeholder")}
              rows={2}
              className="min-h-[44px] resize-none"
              disabled={unavailable}
            />
            {a.busy ? (
              <Button size="icon" variant="outline" onClick={a.stop} aria-label={t("orion.stop")}>
                <Square className="size-4" />
              </Button>
            ) : (
              <Button size="icon" onClick={() => submit(input)} disabled={!input.trim() || unavailable} aria-label={t("orion.send")}>
                <Send className="size-4" />
              </Button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">{t("orion.disclaimer")}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
