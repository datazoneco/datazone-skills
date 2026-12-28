import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { Link } from "react-router-dom"

import { cn } from "@/lib/utils"

import { TABS } from "@/components/layout/nav"

import { HelpLink } from "./bits"

/** Without a guide tab the "?" would lead nowhere. */
const HAS_GUIDE = TABS.some((x) => x.to === "/guide")

/**
 * The heading of every page (the shell already shows the app name as the h1):
 * optional back link to the parent list, h2 title (+ muted count, + "?" to the guide), one-line subtitle, actions on the right.
 */
export function PageHeader({
  title,
  subtitle,
  count,
  help,
  back,
  actions,
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  /** Shown muted beside the title: "1.284 kayıt". */
  count?: ReactNode
  /** Section id of this screen in the in-app guide. */
  help?: string
  /** Detail pages only: the list this page belongs to. `label` is the list's tab name. */
  back?: { to: string; label: string }
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      {back && (
        <Link to={back.to} className="mb-2 inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-2")}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {count != null && <span className="text-sm text-muted-foreground tabular-nums">{count}</span>}
            {help && HAS_GUIDE && <HelpLink section={help} />}
          </div>
          {subtitle && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
