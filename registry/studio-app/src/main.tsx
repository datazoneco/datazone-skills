import React from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import App from "./App"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { OrionProvider } from "@/context/orion-context"
import { getLang } from "@/lib/lang"
import { initTheme } from "@/lib/theme"
import "./index.css"

initTheme()
document.documentElement.lang = getLang()

// Provider order, outermost first: router → the app's data / scope providers → tooltips → Orion → App + Toaster.
// basename comes from Vite's --base, which the builder sets to the app's served path. Never hardcode "/".
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <TooltipProvider delayDuration={200}>
        <OrionProvider>
          <App />
        </OrionProvider>
        <Toaster richColors position="bottom-right" />
      </TooltipProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
