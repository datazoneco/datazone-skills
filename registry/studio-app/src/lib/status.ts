import { CheckCircle2, CircleDot, Clock, Eye, ShieldQuestion } from "lucide-react"

import type { StatusDef } from "@/components/common/status-badge"

/** One map per vocabulary; labels are `status.<code>` in dict-app.ts. Components never choose tones themselves. */
export const WORK_STATUS: Record<string, StatusDef> = {
  new: { tone: "info", icon: CircleDot },
  in_review: { tone: "warning", icon: Eye },
  fixed: { tone: "info", icon: Clock },
  verified: { tone: "success", icon: CheckCircle2 },
  exception: { tone: "neutral", icon: ShieldQuestion, dashed: true },
}
