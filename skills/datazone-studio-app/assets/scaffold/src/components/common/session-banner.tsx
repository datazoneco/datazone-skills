import { AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { useSessionExpired } from "@/lib/session"

/** Shown app-wide once any request has answered 401. */
export function SessionBanner() {
  const t = useT()
  if (!useSessionExpired()) return null
  return (
    <div role="alert" className="border-b border-destructive/30 bg-destructive/10 text-destructive">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-2 text-sm md:px-6">
        <AlertCircle className="size-4 shrink-0" />
        <span className="font-medium">{t("session.expired")}</span>
        <span className="text-destructive/80">{t("session.expired_hint")}</span>
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => window.location.reload()}>
          {t("action.reload_page")}
        </Button>
      </div>
    </div>
  )
}
