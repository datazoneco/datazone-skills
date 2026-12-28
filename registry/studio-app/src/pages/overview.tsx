import { LayoutDashboard } from "lucide-react"

import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { useT } from "@/lib/i18n"

/** Placeholder so the kit builds on its own. Replace it with the overview in the datazone-studio-app skill, references/pages.md. */
export default function OverviewPage() {
  const t = useT()
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("tab.overview")} subtitle={t("ov.subtitle")} />
      <EmptyState icon={<LayoutDashboard />} title={t("ov.empty")} description={t("ov.empty_sub")} />
    </div>
  )
}
