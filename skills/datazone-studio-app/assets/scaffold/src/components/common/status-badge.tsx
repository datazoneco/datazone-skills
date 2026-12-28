import { AlertOctagon, AlertTriangle, CircleDot, Info, type LucideIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { dict } from "@/lib/dict"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** The five tones every status of every app maps onto. No other status colours exist. */
export type Tone = "neutral" | "success" | "warning" | "danger" | "info"

export const TONES: Record<Tone, string> = {
  neutral: "bg-secondary text-secondary-foreground",
  success: "border-success/30 bg-success/15 text-success",
  warning: "border-warning/40 bg-warning/15 text-foreground",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  info: "border-info/30 bg-info/10 text-foreground",
}

/** Solid fills of the same tones, for matrix cells, segment bars, dots and legends. */
export const TONE_FILL: Record<Tone, string> = {
  neutral: "bg-muted-foreground/30",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-info",
}

export interface StatusDef {
  tone: Tone
  icon: LucideIcon
  /** Inactive ends of a lifecycle (retired, locked, archived): dashed border, muted text. */
  dashed?: boolean
}

/**
 * A status pill: icon + label + colour, never colour alone.
 * Each app declares ONE map per vocabulary in lib/status.ts (`Record<Status, StatusDef>`) and passes it here;
 * the label is `status.<status>` in the dictionary. An unknown status shows "Bilinmiyor" with the raw value as title.
 */
export function StatusBadge({ status, map, label, className }: { status: string; map: Record<string, StatusDef>; label?: string; className?: string }) {
  const t = useT()
  const def = map[status]
  const known = `status.${status}` in dict
  const Icon = def?.icon ?? CircleDot
  return (
    <Badge
      variant="outline"
      title={label || known ? undefined : status}
      className={cn("gap-1", def?.dashed ? "border-dashed text-muted-foreground" : TONES[def?.tone ?? "neutral"], className)}
    >
      <Icon aria-hidden />
      {label ?? (known ? t(`status.${status}`) : t("status.unknown"))}
    </Badge>
  )
}

export type Severity = "critical" | "high" | "medium" | "low"

export const SEVERITY: Record<Severity, { icon: LucideIcon; badge: string; text: string; fill: string; chart: string }> = {
  critical: { icon: AlertOctagon, badge: "border-sev-critical/30 bg-sev-critical/10 text-sev-critical", text: "text-sev-critical", fill: "bg-sev-critical", chart: "var(--sev-critical)" },
  high: { icon: AlertTriangle, badge: "border-sev-high/30 bg-sev-high/10 text-sev-high", text: "text-sev-high", fill: "bg-sev-high", chart: "var(--sev-high)" },
  medium: { icon: Info, badge: "border-sev-medium/30 bg-sev-medium/10 text-sev-medium", text: "text-sev-medium", fill: "bg-sev-medium", chart: "var(--sev-medium)" },
  low: { icon: CircleDot, badge: "border-transparent bg-muted text-muted-foreground", text: "text-sev-low", fill: "bg-sev-low", chart: "var(--sev-low)" },
}

const sev = (s: string): Severity => (s.toLowerCase() in SEVERITY ? (s.toLowerCase() as Severity) : "low")

/** Severity of a finding: icon + label, colour as reinforcement. Accepts "CRITICAL" or "critical". */
export function SeverityBadge({ severity, className }: { severity: string; className?: string }) {
  const t = useT()
  const s = sev(severity)
  const Icon = SEVERITY[s].icon
  return (
    <Badge variant="outline" className={cn("gap-1", SEVERITY[s].badge, className)}>
      <Icon aria-hidden />
      {t(`sev.${s}`)}
    </Badge>
  )
}

export function SeverityIcon({ severity, className }: { severity: string; className?: string }) {
  const t = useT()
  const s = sev(severity)
  const Icon = SEVERITY[s].icon
  return <Icon className={cn("size-4 shrink-0", SEVERITY[s].text, className)} aria-label={t(`sev.${s}`)} />
}
