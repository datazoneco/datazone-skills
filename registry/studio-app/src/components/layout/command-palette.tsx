import { useEffect, useState, type ReactNode } from "react"
import { Search, Sparkles } from "lucide-react"
import { useLocation, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { useOrion } from "@/context/orion-context"
import { useT } from "@/lib/i18n"

import { scopeSearch } from "@/lib/scope"

import { TABS } from "./nav"

export interface PaletteAction {
  label: string
  icon?: ReactNode
  disabled?: boolean
  run: () => void
}

/**
 * ⌘K / Ctrl+K, the same four groups in every app, in this order:
 * Pages → Search (from 2 characters: the app's main list, then "Ask Orion") → the app's records (`children`) → Actions.
 * `searchTo` builds the main list's URL for a term (`(q) => "/findings?q=" + encodeURIComponent(q)`).
 */
export function CommandPalette({ searchTo, searchLabel, actions = [], children }: { searchTo?: (q: string) => string; searchLabel?: (q: string) => string; actions?: PaletteAction[]; children?: ReactNode }) {
  const t = useT()
  const navigate = useNavigate()
  const { search } = useLocation()
  const { ask, setOpen: openOrion } = useOrion()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const close = () => {
    setOpen(false)
    setQ("")
  }
  const term = q.trim()

  return (
    <>
      <Button variant="outline" size="sm" className="gap-2 text-muted-foreground" onClick={() => setOpen(true)} aria-label={t("palette.open")}>
        <Search />
        <span className="hidden lg:inline">{t("palette.short")}</span>
        <kbd className="hidden rounded border bg-muted px-1.5 font-mono text-[10px] lg:inline">⌘K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())} title={t("palette.open")} description={t("palette.placeholder")}>
        <CommandInput value={q} onValueChange={setQ} placeholder={t("palette.placeholder")} />
        <CommandList>
          <CommandEmpty>{t("palette.empty")}</CommandEmpty>
          <CommandGroup heading={t("palette.pages")}>
            {TABS.map((x) => (
              <CommandItem
                key={x.to}
                value={`page ${t(x.key)}`}
                onSelect={() => {
                  close()
                  navigate({ pathname: x.to, search: scopeSearch(search) })
                }}
              >
                <x.icon />
                {t(x.key)}
              </CommandItem>
            ))}
          </CommandGroup>
          {term.length >= 2 && (
            <CommandGroup heading={t("palette.search")}>
              {searchTo && (
                <CommandItem
                  value={`search ${term}`}
                  onSelect={() => {
                    close()
                    navigate(searchTo(term))
                  }}
                >
                  <Search />
                  {searchLabel ? searchLabel(term) : term}
                </CommandItem>
              )}
              <CommandItem
                value={`ask ${term}`}
                onSelect={() => {
                  close()
                  ask({ question: term })
                }}
              >
                <Sparkles className="text-ai" />
                {t("palette.ask", { q: term })}
              </CommandItem>
            </CommandGroup>
          )}
          {children}
          <CommandGroup heading={t("palette.actions")}>
            {actions.map((a) => (
              <CommandItem
                key={a.label}
                value={`action ${a.label}`}
                disabled={a.disabled}
                onSelect={() => {
                  close()
                  a.run()
                }}
              >
                {a.icon}
                {a.label}
              </CommandItem>
            ))}
            <CommandItem
              value={`action ${t("orion.open")}`}
              onSelect={() => {
                close()
                openOrion(true)
              }}
            >
              <Sparkles className="text-ai" />
              {t("orion.open")}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
