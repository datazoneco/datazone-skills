import { lazy } from "react"
import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { CommandPalette } from "@/components/layout/command-palette"

/**
 * Every page needs a Route here: an imported-but-unrouted page is tree-shaken out and 404s at runtime.
 * Each page is its own lazy chunk; AppShell wraps the routed Outlet in RouteBoundary + Suspense(PageSkeleton).
 */
const OverviewPage = lazy(() => import("@/pages/overview"))
const NotFoundPage = lazy(() => import("@/pages/not-found"))

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell palette={<CommandPalette />} />}>
        <Route index element={<OverviewPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
