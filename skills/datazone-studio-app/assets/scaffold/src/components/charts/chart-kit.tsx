/**
 * The app's one chart helper file. Charts are recharts, dressed here so every chart in every app reads the same:
 * 11 px muted axis text, horizontal hairlines only, 4 px rounded data ends, bars ≤ 40 px, no animation,
 * colours only from the --viz-* (and --sev-*, --success, --destructive) tokens, a legend under the plot when
 * there are two or more series, one tooltip box. Add chart types here, not in page folders.
 */
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** `<XAxis {...AXIS} />`, `<YAxis {...AXIS} width={48} />` */
export const AXIS = { tick: { fontSize: 11, fill: "var(--muted-foreground)" }, tickLine: false, axisLine: false } as const
/** `<CartesianGrid {...GRID} />` */
export const GRID = { stroke: "var(--viz-grid)", vertical: false } as const
/** `<Tooltip cursor={CURSOR} content={…} />` */
export const CURSOR = { fill: "var(--muted)", opacity: 0.5 } as const
/** `<Bar {...BAR} fill={VIZ.main} />`; horizontal bars use `radius={[0, 4, 4, 0]}`. */
export const BAR = { radius: [4, 4, 0, 0] as [number, number, number, number], maxBarSize: 40, isAnimationActive: false } as const
/** `<Line {...LINE} stroke={VIZ.main} />` */
export const LINE = { strokeWidth: 2, dot: false, isAnimationActive: false } as const

/** What each chart colour means. Pick by meaning, not by position in a list. */
export const VIZ = {
  /** the main series: plan, budget, forecast */
  main: "var(--viz-1)",
  /** what it is compared with: actuals */
  compare: "var(--viz-2)",
  /** an increase in a bridge / waterfall */
  up: "var(--viz-up)",
  /** a decrease in a bridge / waterfall */
  down: "var(--viz-down)",
  /** reference: last year, peers, start and end totals */
  ref: "var(--viz-ref)",
  /** favourable / unfavourable against a target */
  good: "var(--success)",
  bad: "var(--destructive)",
} as const

/**
 * The plot area: a fixed height (so loading and loaded are the same size) and an accessible name.
 * `label` says what the chart shows in one sentence; put a sentence with the conclusion above or below the chart too.
 */
export function ChartFrame({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className={cn("h-[260px] w-full min-w-0", className)}>
      {children}
    </div>
  )
}

export interface TipRow {
  label: ReactNode
  value: ReactNode
  /** A CSS colour (`VIZ.main`) for the swatch. */
  color?: string
}

/** The tooltip box. Values arrive formatted by lib/format.ts, with their unit. */
export function ChartTip({ title, rows, note }: { title?: ReactNode; rows: TipRow[]; note?: ReactNode }) {
  return (
    <div className="min-w-40 rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {title && <p className="mb-1 font-medium">{title}</p>}
      {rows.map((r, i) => (
        <p key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {r.color && <span className="size-2.5 rounded-[3px]" style={{ background: r.color }} aria-hidden />}
            {r.label}
          </span>
          <span className="font-medium tabular-nums">{r.value}</span>
        </p>
      ))}
      {note && <p className="mt-1 text-muted-foreground">{note}</p>}
    </div>
  )
}

export interface LegendItem {
  label: ReactNode
  color: string
  /** bar = square, line = short stroke, dot = point, dash = dashed stroke (targets, forecasts). */
  shape?: "bar" | "line" | "dot" | "dash"
}

/** The legend, under the plot. Only for two or more series; a single series is named in the panel title. */
export function ChartLegend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground", className)}>
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5">
          {it.shape === "line" ? (
            <span className="h-0.5 w-3.5 rounded" style={{ background: it.color }} aria-hidden />
          ) : it.shape === "dash" ? (
            <span className="w-3.5 border-t-2 border-dashed" style={{ borderColor: it.color }} aria-hidden />
          ) : it.shape === "dot" ? (
            <span className="size-2 rounded-full" style={{ background: it.color }} aria-hidden />
          ) : (
            <span className="size-2.5 rounded-[3px]" style={{ background: it.color }} aria-hidden />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  )
}
