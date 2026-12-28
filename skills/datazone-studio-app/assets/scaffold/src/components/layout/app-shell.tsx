import { createContext, Fragment, Suspense, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { FlaskConical } from "lucide-react"
import { Link, NavLink, Outlet, useLocation } from "react-router-dom"

import { DatazoneLogo } from "@/components/brand/datazone-logo"
import { PageSkeleton } from "@/components/common/page-skeleton"
import { RouteBoundary } from "@/components/common/route-boundary"
import { SessionBanner } from "@/components/common/session-banner"
import { OrionPanel } from "@/components/orion/orion-panel"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IS_MOCK } from "@/lib/app"
import { branch } from "@/lib/datazone"
import { useT } from "@/lib/i18n"

import { LangToggle, OrionButton, ThemeToggle, UserAvatar } from "./header-controls"
import { scopeSearch } from "@/lib/scope"

import { activeTab, detailCrumbs, TABS } from "./nav"

/** A build that is not on `main` (a branch deployment): tagged in the header and in the tab title. */
export const IS_PREVIEW = !!branch && branch !== "main" && !/\/main-[0-9a-f]+\//.test(import.meta.env.BASE_URL)

const CrumbContext = createContext<(leaf: ReactNode | null) => void>(() => {})

/**
 * A detail page names its breadcrumb leaf (the record, not its id):
 * `useCrumb(row ? <EntityTag code={row.code} name={row.name} /> : null, row?.id)`.
 * `key` identifies what the leaf shows; the crumb updates when it changes.
 */
export function useCrumb(leaf: ReactNode | null, key: string | null | undefined): void {
  const set = useContext(CrumbContext)
  useEffect(() => {
    set(key ? leaf : null)
    return () => set(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, key])
}

/**
 * The shell of every studio app. Top to bottom:
 *   banners (session expired · sample data) → sticky header → app title + one sentence → tabs → `strip` → page.
 * Header, left to right: logo │ breadcrumb … `scope` selects · ⌘K · Orion │ TR/EN · theme · user.
 * Pages render only their content: the shell owns the max width, the padding, the error boundary and the loading state.
 *
 * `scope`   the app-wide selectors (period, company, version); they also show under the title on a phone.
 * `palette` the app's <CommandPalette …/>.
 * `strip`   the app's <ContextStrip …/>, when results come from a compute step.
 */
export function AppShell({ scope, palette, strip }: { scope?: ReactNode; palette: ReactNode; strip?: ReactNode }) {
  const t = useT()
  const { pathname, search } = useLocation()
  const tab = activeTab(pathname)
  const [leaf, setLeaf] = useState<ReactNode | null>(null)
  const shared = scopeSearch(search)

  const crumbs = useMemo(() => {
    const details = tab.to === "/" ? [] : detailCrumbs(pathname)
    if (leaf && details.length) details[details.length - 1] = { label: "", to: undefined }
    return [
      { label: t("app.title") as ReactNode, to: "/" as string | undefined },
      { label: t(tab.key) as ReactNode, to: details.length ? tab.to : undefined },
      ...details.map((d, i) => ({ label: (i === details.length - 1 && leaf ? leaf : d.label) as ReactNode, to: d.to })),
    ]
  }, [pathname, tab, leaf, t])

  useEffect(() => {
    document.title = `${IS_PREVIEW ? `${t("header.preview_title")} · ` : ""}${t(tab.key)} · ${t("app.title")}`
  }, [tab, t])

  return (
    <div className="min-h-svh bg-background">
      <SessionBanner />
      {IS_MOCK && (
        <div role="status" className="border-b bg-muted/60 text-muted-foreground print:hidden">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-1.5 text-xs md:px-6">
            <FlaskConical className="size-3.5 shrink-0" />
            <span className="truncate">{t("header.mock")}</span>
          </div>
        </div>
      )}
      <header className={`sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 print:hidden ${IS_PREVIEW ? "border-t-2 border-t-warning" : ""}`}>
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 sm:gap-3 md:px-6">
          <Link to={{ pathname: "/", search: shared }} className="shrink-0 rounded-sm" aria-label={t("app.title")}>
            <DatazoneLogo className="h-6" />
          </Link>
          {IS_PREVIEW && <span className="hidden rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-foreground sm:inline">{t("header.preview")}</span>}
          <Separator orientation="vertical" className="hidden h-6 sm:block" />
          <Breadcrumb className="min-w-0 flex-1">
            <BreadcrumbList className="flex-nowrap">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1
                // a phone shows the leaf only; the app name comes back at lg
                const visibility = last ? "min-w-0" : i === 0 ? "hidden lg:inline-flex" : "hidden md:inline-flex"
                return (
                  <Fragment key={i}>
                    {i > 0 && <BreadcrumbSeparator className={i === 1 ? "hidden lg:block" : "hidden md:block"} />}
                    <BreadcrumbItem className={`${visibility} whitespace-nowrap`}>
                      {last ? (
                        <BreadcrumbPage className="truncate">{c.label}</BreadcrumbPage>
                      ) : c.to ? (
                        <BreadcrumbLink asChild>
                          <Link to={{ pathname: c.to, search: shared }}>{c.label}</Link>
                        </BreadcrumbLink>
                      ) : (
                        <span className="truncate">{c.label}</span>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                )
              })}
            </BreadcrumbList>
          </Breadcrumb>
          {scope && <div className="hidden items-center gap-2 sm:flex">{scope}</div>}
          {palette}
          <OrionButton />
          <Separator orientation="vertical" className="hidden h-6 sm:block" />
          <LangToggle className="hidden sm:flex" />
          <ThemeToggle />
          <UserAvatar className="hidden sm:flex" />
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 pt-6 md:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t("app.title")}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t("app.subtitle")}</p>
        {scope && <div className="mt-3 flex flex-wrap gap-2 sm:hidden">{scope}</div>}
        <Tabs value={tab.to} className="mt-5 print:hidden">
          <nav className="-mx-4 flex items-center gap-2 overflow-x-auto overflow-y-hidden px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
            <TabsList>
              {TABS.map((x) => (
                <TabsTrigger key={x.to} value={x.to} asChild>
                  <NavLink to={{ pathname: x.to, search: shared }} end={x.end}>
                    {t(x.key)}
                  </NavLink>
                </TabsTrigger>
              ))}
            </TabsList>
            <LangToggle className="ml-auto sm:hidden" />
          </nav>
        </Tabs>
        {strip}
      </div>

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-6">
        <CrumbContext.Provider value={setLeaf}>
          <RouteBoundary resetKey={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </RouteBoundary>
        </CrumbContext.Provider>
      </main>
      <OrionPanel />
    </div>
  )
}
