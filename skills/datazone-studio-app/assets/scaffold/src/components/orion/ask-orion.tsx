import { Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useOrion, type OrionRequest } from "@/context/orion-context"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/**
 * "Orion'a sor" about what is on screen: opens the panel and sends `request` (question + the record's facts as
 * context). Use it in a head card's action strip (`className="ml-auto"`) and in panel actions.
 */
export function AskOrion({ request, label, className }: { request: OrionRequest; label?: string; className?: string }) {
  const t = useT()
  const { ask } = useOrion()
  return (
    <Button size="sm" variant="outline" className={cn("gap-1.5 border-ai/40 text-ai-foreground hover:bg-ai/10 hover:text-ai-foreground", className)} onClick={() => ask(request)}>
      <Sparkles className="text-ai" />
      {label ?? t("orion.ask")}
    </Button>
  )
}
