import type { ReactNode } from "react"
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react"
import { Link } from "react-router-dom"

import { InfoTip } from "@/components/common/bits"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface KpiCardProps {
  label: string
  /** What the number is, its unit and what it is compared with. Every KPI has one. */
  help: ReactNode
  value: ReactNode
  /** Shown small and muted after the value: "TL", "gün", "/ 21". */
  unit?: ReactNode
  /** The reference line under the value: "B2025_V1 bütçesine göre", "son 12 ay". */
  hint?: ReactNode
  /** Change against the reference, already formatted ("+%12,4"); `good` decides the colour, not the sign. */
  delta?: { text: string; direction: "up" | "down"; good?: boolean }
  icon?: ReactNode
  /** Colour the value only when it means something. */
  tone?: "critical" | "warn" | "ok"
  /** Makes the tile a way into the list it summarises. */
  to?: string
  toLabel?: string
  loading?: boolean
  className?: string
}

const TONE = { critical: "text-sev-critical", warn: "text-warning-foreground", ok: "text-success" } as const

/** One headline number: label + "?", value (+ unit), reference line (+ delta), optional link to the list behind it. */
export function KpiCard({ label, help, value, unit, hint, delta, icon, tone, to, toLabel, loading, className }: KpiCardProps) {
  const Trend = delta?.direction === "down" ? TrendingDown : TrendingUp
  return (
    <Card className={cn("gap-2", className)}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
          {label}
          <InfoTip>{help}</InfoTip>
        </CardTitle>
        {icon && <span className="text-muted-foreground [&>svg]:size-4">{icon}</span>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {loading ? (
          <>
            <Skeleton className="h-8 w-28" />
            <Skeleton className="mt-2 h-3 w-36" />
          </>
        ) : (
          <>
            <div className={cn("text-2xl font-semibold tracking-tight tabular-nums", tone && TONE[tone])}>
              {value}
              {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
            </div>
            {(hint || delta) && (
              <p className="mt-1 text-xs text-muted-foreground">
                {delta && (
                  <span className={cn("mr-1.5 inline-flex items-center gap-0.5 font-medium tabular-nums", delta.good === undefined ? "text-foreground" : delta.good ? "text-success" : "text-destructive")}>
                    <Trend className="size-3" aria-hidden />
                    {delta.text}
                  </span>
                )}
                {hint}
              </p>
            )}
            {to && (
              <Link to={to} className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-medium hover:underline">
                {toLabel}
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** The KPI row. Four tiles by default; pass `five` for five. Use it for the loading state too, so nothing jumps. */
export function KpiRow({ five, children }: { five?: boolean; children: ReactNode }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", five ? "lg:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4")}>{children}</div>
}
