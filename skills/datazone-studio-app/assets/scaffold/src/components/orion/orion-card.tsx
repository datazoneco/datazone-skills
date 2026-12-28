import type { ReactNode } from "react"
import { MessageSquareText, RefreshCw, Sparkles, TriangleAlert } from "lucide-react"

import { MarkdownLite } from "@/components/orion/markdown-lite"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useOrion, type OrionRequest } from "@/context/orion-context"
import { timeOrDate } from "@/lib/format"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/**
 * Text that Orion wrote, shown on a page: an executive summary, the explanation of a finding.
 * The only teal surface besides the Orion button and panel. The text is stored (not regenerated on every visit),
 * says when it was written, and warns when the facts changed since.
 *
 * `text` undefined + `onGenerate` → the card offers to generate. `request` adds "Orion'a sor" with this card's context.
 */
export function OrionCard({
  title,
  text,
  generatedAt,
  loading,
  stale,
  error,
  onGenerate,
  request,
  compact,
  className,
  children,
}: {
  title: string
  text?: string | null
  /** When the stored text was written (ISO). */
  generatedAt?: string | null
  loading?: boolean
  /** The facts behind the text changed after it was written. */
  stale?: boolean
  error?: string | null
  onGenerate?: () => void
  request?: OrionRequest
  compact?: boolean
  className?: string
  /** Structured content instead of / below the text (a list of highlights, a gauge). */
  children?: ReactNode
}) {
  const t = useT()
  const { ask } = useOrion()
  return (
    <section className={cn("rounded-xl border border-ai/30 bg-ai/[0.06] p-4", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-ai/15 text-ai-foreground">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <h3 className="text-sm font-semibold">{title}</h3>
        <div className="ml-auto flex items-center gap-1">
          {request && (
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => ask(request)}>
              <MessageSquareText />
              {t("orion.ask")}
            </Button>
          )}
          {onGenerate && text && !loading && (
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={onGenerate}>
              <RefreshCw />
              {t("orion.regenerate")}
            </Button>
          )}
        </div>
      </div>
      <div className="mt-3 text-sm">
        {loading ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-4 w-full bg-ai/15" />
            <Skeleton className="h-4 w-11/12 bg-ai/15" />
            <Skeleton className="h-4 w-2/3 bg-ai/15" />
          </div>
        ) : text ? (
          <div className={cn(compact && "line-clamp-6")}>
            <MarkdownLite text={text} />
          </div>
        ) : onGenerate ? (
          <Button size="sm" variant="outline" className="h-7 bg-background text-xs" onClick={onGenerate}>
            <Sparkles className="text-ai" />
            {t("orion.explain")}
          </Button>
        ) : null}
        {children}
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {stale && text && !loading && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-warning-foreground">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
          {t("orion.stale")}
        </p>
      )}
      {text && generatedAt && !loading && <p className="mt-2 text-[11px] text-muted-foreground">{t("orion.generated", { when: timeOrDate(generatedAt) })}</p>}
    </section>
  )
}
