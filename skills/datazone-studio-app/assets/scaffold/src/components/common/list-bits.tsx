/**
 * The parts every list page shares, so lists filter, sort and open rows the same way in every app:
 * SearchInput, MultiFilter, ClearFilters, SortHead, rowLink, useListBack.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Search, X } from "lucide-react"
import { useLocation, type NavigateFunction } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { TableHead } from "@/components/ui/table"
import { useT } from "@/lib/i18n"
import { scopeSearch } from "@/lib/scope"
import { cn } from "@/lib/utils"

/** A filter that is set is marked the same way on every control. */
export const FILTER_ACTIVE = "border-foreground/30 bg-muted/40"

/**
 * The search box of a list. The text is local while typing and reaches `onChange` (→ the URL's `q`) after 300 ms.
 * It follows `value` when the URL changes from outside (back button, "clear filters").
 */
export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (q: string) => void; placeholder?: string; className?: string }) {
  const t = useT()
  const [text, setText] = useState(value)
  const sent = useRef(value)
  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value
      setText(value)
    }
  }, [value])
  useEffect(() => {
    if (text === sent.current) return
    const id = setTimeout(() => {
      sent.current = text
      onChange(text)
    }, 300)
    return () => clearTimeout(id)
  }, [text, onChange])
  return (
    <div className={cn("relative min-w-60 flex-1 md:max-w-sm", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder ?? t("list.search")}
        aria-label={placeholder ?? t("list.search")}
        className={cn("h-8 px-8 [&::-webkit-search-cancel-button]:hidden", value && FILTER_ACTIVE)}
      />
      {text && (
        <button
          type="button"
          aria-label={t("action.clear_search")}
          onClick={() => {
            setText("")
            sent.current = ""
            onChange("")
          }}
          className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export interface FilterOption {
  value: string
  label: ReactNode
  /** Shown before the label: a SeverityIcon, a status icon. */
  icon?: ReactNode
  count?: number
}

/**
 * A filter that takes several values (status, severity, owner): a button that names the filter and what is
 * chosen, with a checkbox menu. In the URL it is a repeated key (`?status=OPEN&status=IN_REVIEW`).
 * Use a plain `Select size="sm"` only for a filter where exactly one value makes sense (a period, a view).
 */
export function MultiFilter({ label, options, value, onChange, className }: { label: string; options: FilterOption[]; value: string[]; onChange: (v: string[]) => void; className?: string }) {
  const chosen = options.filter((o) => value.includes(o.value))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={cn("max-w-56 justify-between gap-2 font-normal", chosen.length > 0 && FILTER_ACTIVE, className)}>
          <span className="truncate">
            <span className="text-muted-foreground">{label}</span>
            {chosen.length === 1 && <span className="ml-1.5 font-medium">{chosen[0].label}</span>}
            {chosen.length > 1 && <span className="ml-1.5 font-medium tabular-nums">{chosen.length}</span>}
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        {options.map((o) => (
          <DropdownMenuCheckboxItem
            key={o.value}
            checked={value.includes(o.value)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(on) => onChange(on ? [...value, o.value] : value.filter((v) => v !== o.value))}
          >
            {o.icon}
            <span className="flex-1">{o.label}</span>
            {o.count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{o.count}</span>}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The last control of a filter bar; `count` = how many filters are set. Renders nothing when none is. */
export function ClearFilters({ count, onClear }: { count: number; onClear: () => void }) {
  const t = useT()
  if (!count) return null
  return (
    <Button variant="ghost" size="sm" onClick={onClear}>
      <X />
      {t("action.clear_filters_n", { n: count })}
    </Button>
  )
}

/**
 * A sortable column head. `sort` is the URL value `key:dir`. The first click sorts numbers and dates
 * descending (`numeric`, also right-aligned) and text ascending;
 * `descFirst` alone sorts a left-aligned column such as severity descending first; the second click reverses; there is no third "unsorted" state.
 */
export function SortHead({ col, sort, onSort, numeric, descFirst = numeric, className, children }: { col: string; sort: string; onSort: (sort: string) => void; numeric?: boolean; descFirst?: boolean; className?: string; children: string }) {
  const t = useT()
  const [key, dir] = sort.split(":")
  const active = key === col
  const next = active ? (dir === "asc" ? "desc" : "asc") : descFirst ? "desc" : "asc"
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown
  return (
    <TableHead className={cn(numeric && "text-right", className)} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <Button
        variant="ghost"
        size="sm"
        className={cn("-mx-2 h-7 gap-1 px-2 text-xs font-medium", numeric && "flex-row-reverse", active && "text-foreground")}
        onClick={() => onSort(`${col}:${next}`)}
        aria-label={t("list.sort", { column: children })}
      >
        {children}
        <Icon className="size-3" />
      </Button>
    </TableHead>
  )
}

/**
 * Props that make a table row open its record: the whole row is the link, ⌘ / Ctrl-click opens a new tab,
 * clicks on real controls inside the row are left alone, Enter opens it from the keyboard.
 * The list's current search travels in router state, so the detail page's back link returns to the same view.
 *   <TableRow key={r.id} {...rowLink(navigate, `/findings/${encodeURIComponent(r.id)}`, search)}>
 */
export function rowLink(navigate: NavigateFunction, to: string, search: string) {
  const target = { pathname: to, search: scopeSearch(search) }
  const open = () => navigate(target, { state: { from: search } })
  return {
    role: "link" as const,
    tabIndex: 0,
    className: "cursor-pointer hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    onClick: (e: MouseEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest("a, button, input, label, [role=checkbox], [role=menuitem]")) return
      if (e.metaKey || e.ctrlKey) window.open(`${import.meta.env.BASE_URL.replace(/\/$/, "")}${to}${target.search}`, "_blank", "noopener")
      else open()
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" && e.target === e.currentTarget) open()
    },
  }
}

/**
 * Where a detail page's back link goes: the list as the user left it (filters, sort, page), or the plain list
 * with the scope when the page was opened directly. A hook: call it at the top of the page, before any early return.
 *   const back = useListBack("/findings")  …  <PageHeader back={{ to: back, label }} />
 */
export function useListBack(listPath: string): string {
  const { state, search } = useLocation()
  const from = (state as { from?: string } | null)?.from
  return `${listPath}${typeof from === "string" ? from : scopeSearch(search)}`
}
