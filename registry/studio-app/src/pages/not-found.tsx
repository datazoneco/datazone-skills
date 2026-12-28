import { SearchX } from "lucide-react"
import { Link } from "react-router-dom"

import { EmptyState } from "@/components/common/empty-state"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"

export default function NotFoundPage() {
  const t = useT()
  return (
    <EmptyState
      icon={<SearchX />}
      title={t("common.not_found")}
      action={
        <Button asChild variant="outline" size="sm">
          <Link to="/">{t("tab.overview")}</Link>
        </Button>
      }
    />
  )
}
