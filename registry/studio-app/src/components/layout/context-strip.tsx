import { useEffect, useState, type ReactNode } from "react"
import { Loader2, RefreshCw, TriangleAlert, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

function useElapsed(since: number | null | undefined): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!since) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [since])
  return since ? Math.max(0, Math.round((now - since) / 1000)) : 0
}

/** One fact of the strip: icon, muted label, value; the tooltip gives the full date or the source. */
export function StripItem({ icon: Icon, label, tip, children }: { icon: LucideIcon; label: string; tip?: ReactNode; children: ReactNode }) {
  const body = (
    <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground tabular-nums">{children}</span>
    </span>
  )
  if (!tip) return body
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent className="max-w-xs">{tip}</TooltipContent>
    </Tooltip>
  )
}

/**
 * The context of every number on the page, under the tabs: scope, data date, what it is compared with, when the
 * results were computed (`children` = StripItems), plus the recompute button.
 * Use it in apps whose results come from a compute step (a view refresh, a flow run). While recomputing, the
 * previous results stay on screen and the strip counts the seconds; it never shows a made-up percentage.
 */
export function ContextStrip({
  children,
  refreshing,
  refreshStartedAt,
  onRefresh,
  stale,
  pendingSaves = 0,
  error,
}: {
  children: ReactNode
  refreshing?: boolean
  /** Date.now() when the running recompute started. */
  refreshStartedAt?: number | null
  /** Omit when the user cannot trigger a recompute. */
  onRefresh?: () => void
  /** Source data is newer than the results. */
  stale?: boolean
  /** Saves made since the last recompute that the results do not include yet. */
  pendingSaves?: number
  error?: string | null
}) {
  const t = useT()
  const elapsed = useElapsed(refreshing ? refreshStartedAt : null)
  const attention = (stale || pendingSaves > 0) && !refreshing
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-3 py-1.5 text-xs print:hidden" aria-label={t("strip.label")}>
      {children}
      {pendingSaves > 0 && !refreshing && (
        <span className="inline-flex items-center gap-1 text-foreground">
          <TriangleAlert className="size-3.5 text-warning" aria-hidden />
          {t("strip.pending", { n: pendingSaves })}
        </span>
      )}
      {stale && !refreshing && (
        <span className="inline-flex items-center gap-1 text-foreground">
          <TriangleAlert className="size-3.5 text-warning" aria-hidden />
          {t("strip.stale")}
        </span>
      )}
      {error && !refreshing && (
        <span className="inline-flex max-w-full items-center gap-1 truncate text-destructive" title={error}>
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
          {error}
        </span>
      )}
      <div className="ml-auto flex items-center gap-2">
        {refreshing && (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground" aria-live="polite">
            <Loader2 className="size-3.5 animate-spin" />
            {t("strip.refreshing", { s: elapsed })}
          </span>
        )}
        {onRefresh && (
          <Button size="sm" variant="outline" className={cn("h-7 gap-1.5 text-xs", attention && "border-warning/60")} onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={cn(refreshing && "animate-spin")} />
            {pendingSaves > 0 ? t("strip.refresh_now") : t("strip.refresh")}
          </Button>
        )}
      </div>
    </div>
  )
}
