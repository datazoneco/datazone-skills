/** Small shared pieces: InfoTip, HelpLink, Panel, ValueChip, EntityTag, Pager, SaveBar. */
import type { ReactNode } from "react"
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, CircleHelp, Loader2, Lock, Save, Undo2 } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { EmptyState } from "@/components/common/empty-state"
import { ErrorState } from "@/components/common/error-state"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/lib/i18n"
import { scopeSearch } from "@/lib/scope"
import { cn } from "@/lib/utils"

/** The "?" next to a label: what the number is, its unit and what it is compared with. */
export function InfoTip({ children, className }: { children: ReactNode; className?: string }) {
  const t = useT()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={t("common.info")}
          className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", className)}
        >
          <CircleHelp className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-72 text-xs leading-relaxed">{children}</TooltipContent>
    </Tooltip>
  )
}

/** "?" to this screen's section of the in-app guide (`/guide#<section>`). Only in apps that have a guide. */
export function HelpLink({ section }: { section: string }) {
  const t = useT()
  const { search } = useLocation()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={{ pathname: "/guide", search: scopeSearch(search), hash: section }}
          aria-label={t("common.help")}
          className="inline-flex size-6 items-center justify-center self-center rounded-full border text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <span className="text-xs font-semibold">?</span>
        </Link>
      </TooltipTrigger>
      <TooltipContent>{t("common.help")}</TooltipContent>
    </Tooltip>
  )
}

/**
 * The titled card every block of a page sits in: title (+ InfoTip), one muted line, actions on the right, then the body.
 * It owns the block's states in a fixed order: error → loading (a skeleton of the final height) → empty → content.
 */
export function Panel({
  title,
  description,
  tip,
  actions,
  error,
  onRetry,
  loading,
  skeletonClassName = "h-60",
  empty,
  className,
  contentClassName,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  tip?: ReactNode
  actions?: ReactNode
  error?: unknown
  onRetry?: () => void
  loading?: boolean
  /** Height of the loading skeleton = height of the loaded content, so nothing jumps. */
  skeletonClassName?: string
  /** When set (and not loading / failed), shown instead of the children. */
  empty?: { title: string; description?: string; icon?: ReactNode; action?: ReactNode } | null
  className?: string
  contentClassName?: string
  children?: ReactNode
}) {
  return (
    <Card className={cn("min-w-0 gap-3", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-1 text-sm">
          {title}
          {tip && <InfoTip>{tip}</InfoTip>}
        </CardTitle>
        {description && <CardDescription className="text-xs">{description}</CardDescription>}
        {actions && <CardAction className="flex flex-wrap items-center gap-2">{actions}</CardAction>}
      </CardHeader>
      <CardContent className={contentClassName}>
        {error ? (
          <ErrorState error={error} onRetry={onRetry} />
        ) : loading ? (
          <Skeleton className={cn("w-full", skeletonClassName)} />
        ) : empty ? (
          <EmptyState className="py-8" {...empty} />
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}

/** A value inside a sentence: "ciro <ValueChip tone="up" dir="up">+%12,4</ValueChip> arttı". */
export function ValueChip({ children, tone, dir }: { children: ReactNode; tone?: "up" | "down" | "critical" | "warning"; dir?: "up" | "down" }) {
  const toneCls = {
    up: "border-success/30 bg-success/10 text-success",
    down: "border-viz-down/30 bg-viz-down/10 text-viz-down",
    critical: "border-sev-critical/30 bg-sev-critical/10 text-sev-critical",
    warning: "border-warning/40 bg-warning/10 text-foreground",
  }
  return (
    <span className={cn("mx-0.5 inline-flex h-6 items-center gap-0.5 rounded-full border px-2.5 align-middle text-[13px] font-medium tabular-nums", tone ? toneCls[tone] : "bg-background")}>
      {dir === "up" && <ArrowUp className="size-3.5" aria-hidden />}
      {dir === "down" && <ArrowDown className="size-3.5" aria-hidden />}
      {children}
    </span>
  )
}

/** An entity as "kind · code · name": the code in mono, the name in prose (it truncates; the full text is in the title). */
export function EntityTag({ kind, code, name, className }: { kind?: string; code: string; name?: string; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-baseline gap-1.5", className)} title={[kind, code, name].filter(Boolean).join(" · ")}>
      {kind && <span className="shrink-0 text-xs text-muted-foreground">{kind}</span>}
      <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{code}</span>
      {name && <span className="min-w-0 truncate">{name}</span>}
    </span>
  )
}

/**
 * The footer of a table card: "1–50 / 1.284" on the left, "Sayfa 1 / 26" and the two chevrons on the right.
 * Put it inside the table's Card, after the scroll wrapper. It renders nothing for a single page.
 */
export function Pager({ page, pages, summary, onPage }: { page: number; pages: number; summary?: ReactNode; onPage: (p: number) => void }) {
  const t = useT()
  if (pages <= 1 && !summary) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-sm text-muted-foreground">
      <span className="tabular-nums">{summary}</span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <span className="tabular-nums">{t("pager.of", { page, pages })}</span>
          <Button variant="outline" size="icon" className="size-8" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t("pager.prev")}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-8" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t("pager.next")}>
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}

/**
 * The one place a page's unsaved edits are saved or discarded: "n kaydedilmemiş değişiklik · Vazgeç · Kaydet (n)".
 * Render it directly under the tabs (first child of the page) while there are edits; it renders nothing otherwise.
 * `locked` replaces it with the read-only reason. ⌘S / Ctrl+S is wired by the page (datazone-studio-app skill, references/patterns.md).
 */
export function SaveBar({ count, saving, onSave, onDiscard, locked, extra }: { count: number; saving?: boolean; onSave: () => void; onDiscard: () => void; locked?: ReactNode; extra?: ReactNode }) {
  const t = useT()
  if (locked) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2 text-sm text-muted-foreground" role="status">
        <Lock className="size-4 shrink-0" />
        {locked}
      </div>
    )
  }
  if (!count && !saving) return null
  return (
    <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-md border border-warning/40 bg-[color-mix(in_oklab,var(--warning)_12%,var(--background))] px-3 py-2 text-sm" role="status">
      <span className="size-2 rounded-full bg-warning" aria-hidden />
      <span className="font-medium">{t("common.unsaved", { n: count })}</span>
      {extra}
      <div className="ml-auto flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          <Undo2 />
          {t("action.discard")}
        </Button>
        <Button size="sm" onClick={onSave} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}
          {saving ? t("action.saving") : t("action.save_n", { n: count })}
          <kbd className="ml-1 hidden rounded border border-primary-foreground/30 px-1 font-mono text-[10px] opacity-70 lg:inline">⌘S</kbd>
        </Button>
      </div>
    </div>
  )
}
