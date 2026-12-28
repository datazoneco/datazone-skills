import { LayoutDashboard, type LucideIcon } from "lucide-react"

/**
 * The tab bar: route path, dictionary key and icon (the icon shows in the ⌘K palette), in display order.
 * Order: overview first, then the work lists, then set-up (rules, settings), then the guide last.
 * Routes are registered in App.tsx. Paths and query keys are English in every app; only labels are translated.
 */
export const TABS: readonly { to: string; key: string; icon: LucideIcon; end?: boolean }[] = [
  { to: "/", key: "tab.overview", icon: LayoutDashboard, end: true },
]

/** The tab a pathname belongs to (`/findings/F-01` → `/findings`). */
export function activeTab(pathname: string): (typeof TABS)[number] {
  return TABS.find((x) => x.to !== "/" && (pathname === x.to || pathname.startsWith(`${x.to}/`))) ?? TABS[0]
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/**
 * Breadcrumb segments after the tab, from the path alone: `/findings/F-01` → [{ label: "F-01" }].
 * A code is enough; a detail page that knows a better leaf (the record's name) passes it with `useCrumb`.
 */
export function detailCrumbs(pathname: string): { label: string; to?: string }[] {
  const parts = pathname.split("/").filter(Boolean).map(safeDecode)
  return parts.slice(1).map((p, i, rest) => ({ label: p, to: i < rest.length - 1 ? `/${parts.slice(0, i + 2).map(encodeURIComponent).join("/")}` : undefined }))
}
