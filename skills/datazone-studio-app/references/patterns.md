# Recipes

Contents: [URL filters](#url-filters) · [Table](#table) · [Bulk bar](#bulk-bar) · [Forms](#forms) ·
[Status map](#status-map) · [Chart kit](#chart-kit) · [Editable grid](#editable-grid) · [Unsaved edits](#unsaved-edits) ·
[Timeline and comments](#timeline-and-comments) · [Toasts and alerts](#toasts-and-alerts) · [Orion](#orion) ·
[Copy and i18n](#copy-and-i18n) · [Numbers](#numbers) · [Data loading](#data-loading)

## URL filters

Filters, sort, page, the open tab and the selected record are query parameters. One pair of pure functions per
list, tested, and one hook:

```ts
// lib/findings/list.ts
export interface Filters { q: string; status: string[]; severity: string[]; sort: string; page: number }

export function filtersFromSearch(p: URLSearchParams): Filters {
  return {
    q: p.get("q") ?? "",
    status: p.getAll("status"),
    severity: p.getAll("severity"),
    sort: p.get("sort") ?? "severity:desc",
    page: Math.max(1, Number(p.get("page")) || 1),
  }
}

const DEFAULT_SORT = "severity:desc"

/** Defaults are left out, so a clean URL means the default view. Scope keys (lib/scope.ts) are carried over. */
export function filtersToSearch(f: Filters, keep: URLSearchParams): URLSearchParams {
  const p = new URLSearchParams(scopeSearch(keep.toString()))
  if (f.q.trim()) p.set("q", f.q.trim())
  for (const s of f.status) p.append("status", s)
  for (const s of f.severity) p.append("severity", s)
  if (f.sort !== DEFAULT_SORT) p.set("sort", f.sort)
  if (f.page > 1) p.set("page", String(f.page))
  return p
}

/** How many filters are set, for "Clear filters (n)". */
export const activeCount = (f: Filters) => (f.q.trim() ? 1 : 0) + (f.status.length ? 1 : 0) + (f.severity.length ? 1 : 0)
```

```tsx
const [params, setParams] = useSearchParams()
const filters = useMemo(() => filtersFromSearch(params), [params])
const update = (patch: Partial<Filters>) =>
  setParams((prev) => filtersToSearch({ ...filtersFromSearch(prev), page: 1, ...patch }, prev), { replace: true })
```

- A list with simple filters needs only the kit's `useUrlState()` (`lib/url.ts`: `get`, `all`, `set`; it resets `page` and replaces;
  a page change must keep it: `set({ page: String(n) }, true)`). Use the
  typed version above when filters are also used by links, exports or tests.
- **Replace or push:** anything that changes the *view of the same thing* (filters, sort, page, the open tab,
  a view toggle) is `{ replace: true }`, so Back leaves the page. Anything that *opens something* (a record, a
  document sheet, a chat) is a normal navigation, so Back closes it. Changing any filter resets `page`.
- Keys are English, short and the same across apps: `q` search, `status`, `severity`, `sort=key:dir`, `page`,
  `view`, `tab`, `doc`, `from`, `to`; scope keys `period`, `company`, `version`. Values are the stored codes,
  unchanged (`status=in_review`, `severity=critical`, `stage=hearing`): never translate or re-case a data code.
- Filters that take several values are repeated keys read with `getAll` and edited with `MultiFilter`.
- Search: `<SearchInput value={filters.q} onChange={(q) => update({ q })} />`. It keeps the text locally while
  typing and debounces; that local state is the one allowed exception to "no view state in `useState`".
- A KPI or chart that counts several statuses links with all of them (`?status=new&status=in_review`).
- A page past the end returns no rows, and with `count() OVER ()` no total either: when `page > 1` comes back empty, go to page 1.
- `sort` in SQL: never paste the value. Map it: `ORDER BY {% if sort_key == 'amount:asc' %}f.amount ASC{% elif sort_key == 'amount:desc' %}f.amount DESC{% else %}<default order>{% endif %}, f.finding_id`.
  Severity sorts with `indexOf(['critical','high','medium','low'], f.severity)`.
- KPI tiles, chart marks and Orion citation chips link to the list with the filter already set.

## Table

```tsx
const navigate = useNavigate()
const { search } = useLocation()

<Card className="gap-0 overflow-hidden py-0">
  <Table className="text-[13px]">          {/* shadcn's Table brings its own horizontal scroll container */}
    <TableHeader className="bg-muted/40 text-xs">
      <TableRow className="hover:bg-transparent">
        <TableHead className="w-10"><Checkbox … /></TableHead>
        <SortHead col="supplier" sort={filters.sort} onSort={(sort) => update({ sort })}>{t("col.supplier")}</SortHead>
        <TableHead className="hidden md:table-cell">{t("col.owner")}</TableHead>
        <SortHead col="due" numeric sort={filters.sort} onSort={(sort) => update({ sort })}>{t("col.due")}</SortHead>
        <SortHead col="amount" numeric sort={filters.sort} onSort={(sort) => update({ sort })}>{t("col.amount")}</SortHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((r) => (
        <TableRow key={r.id} {...rowLink(navigate, `/invoices/${encodeURIComponent(r.id)}`, search)}>
          …
          <TableCell className="text-right font-medium tabular-nums">{money(r.amount)}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
  <Pager page={page} pages={pages} summary={t("list.range", { from, to, total: number(total) })} onPage={(p) => update({ page: p })} />
</Card>
```

- `SortHead`, `rowLink`, `SearchInput`, `MultiFilter`, `ClearFilters` and `useListBack` are in
  `components/common/list-bits.tsx`. `rowLink` carries the list's search in router state; the detail page's
  `useListBack("/invoices")` uses it, so Back returns to the same filters and page.
- Sorting: a click on a `numeric` column (numbers, dates) sorts descending first, text ascending first; a
  second click reverses; there is no unsorted state. `aria-sort` is set by `SortHead`. A severity column takes `descFirst`.
- Numbers `text-right tabular-nums`; the key amount `font-medium`. Codes `font-mono text-xs text-muted-foreground`.
- Sentence-case headers, never uppercase. Group rows `bg-muted/50`. Inactive rows `text-muted-foreground`.
- 50 rows per page (`PAGE_SIZE`), 24 for a card feed. Server-side paging when the list can pass 500 rows (the query cap).
- Phone: hide secondary columns with `hidden md:table-cell`; the table scrolls inside the card. Any other
  scroll wrapper that contains `sr-only` text needs `relative`.
- Loading rows: `Skeleton className="h-8 w-full"` in each row of the final row count.
- A long list inside a panel (not the page's main table): first 10, then outline "Show more (n)".

## Bulk bar

Appears when rows are selected; selection survives paging and is cleared when filters change.

```tsx
<div className="sticky bottom-4 z-20 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-lg">
  <span className="px-1 text-sm font-medium tabular-nums">{t("bulk.selected", { n })}</span>
  …outline sm actions…
  <Button size="sm" variant="ghost" onClick={clear}><X />{t("bulk.clear")}</Button>
</div>
```

Every bulk change is confirmed in a `ConfirmDialog` that states the count. Partial success is a
`toast.warning` naming how many failed.

## Forms

- **Where:** up to ~6 fields → `Dialog` (`sm:max-w-md`; two columns `sm:max-w-lg` with `grid gap-4 sm:grid-cols-2`).
  A long form → `Sheet` (`w-full overflow-y-auto sm:max-w-lg`, footer `mt-auto flex-row justify-end gap-2 border-t`).
  The form of a detail page's right rail stays inline.
- **Field:** `<div className="space-y-2">` → `Label` (required: a `*` in `text-destructive`) → control →
  help `text-xs text-muted-foreground` → error `text-xs text-destructive` with `aria-invalid` on the control.
- **Footer:** ghost "Cancel", then the primary button named with its verb ("Add", "Save", "Submit"). While
  pending: `Loader2 animate-spin` inside the button, everything disabled, the dialog cannot be dismissed.
- **Trigger:** the page owns the open state and renders the button (in `PageHeader` actions); the dialog is a
  controlled component. No `DialogTrigger` buried in a dialog file.
- **Errors** from the server show inside the dialog above the footer (`text-sm text-destructive`); it stays open.
- **Number inputs:** `inputMode="decimal"`, parse with the UI language's separators, commit on blur, Esc reverts,
  the unit shown beside or inside the field.
- **Save buttons** are disabled until something changed; validation runs on the click and marks the fields.
- **Disabled for another reason** (no permission, a draft elsewhere): wrap in `Tooltip` saying why
  (`<span tabIndex={0} className="inline-flex">` around the button).
- **Control size:** default inside forms; `size="sm"` / `h-8` only in the header, filter bars and toolbars.
- **Picking from a long or remote list:** a combobox (`Popover` + `Command`) whose trigger looks like a
  `SelectTrigger`; in a filter bar it is `h-8` and takes `FILTER_ACTIVE` when set. "Add new" inside it opens a `Dialog`.
- **Copy to clipboard:** a ghost `size-7` icon button beside the value; it answers with `toast.success`.
- **Drop zone:** `rounded-md border border-dashed px-4 py-8 text-center text-sm`, drag-over `border-primary bg-muted/50`.

## Status map

One file per app. Components never define tones.

```ts
// lib/status.ts
import { CircleCheck, CircleDot, Eye, Lock, PencilLine, Send, XCircle } from "lucide-react"
import type { StatusDef } from "@/components/common/status-badge"

export const FINDING_STATUS: Record<string, StatusDef> = {
  new: { tone: "info", icon: CircleDot },
  in_review: { tone: "warning", icon: Eye },
  resolved: { tone: "success", icon: CircleCheck },
  false_positive: { tone: "neutral", icon: XCircle },
}
export const VERSION_STATUS: Record<string, StatusDef> = {
  draft: { tone: "neutral", icon: PencilLine },
  submitted: { tone: "info", icon: Send },
  approved: { tone: "success", icon: CircleCheck },
  locked: { tone: "neutral", icon: Lock, dashed: true },
}
```

`<StatusBadge status={row.status} map={FINDING_STATUS} />`; labels are `status.<code>` in the dictionary.

| Tone | Use for |
|---|---|
| `neutral` | not started, draft, closed, dismissed, out of scope |
| `info` | open, new, submitted, planned, in progress with nobody blocked |
| `warning` | waiting for someone: in review, pending, revision requested, postponed, missing input |
| `success` | done: approved, resolved, passed, published |
| `danger` | failed, rejected, overdue, blocked |

- Matrix cells, segment bars, dots and legends use `TONE_FILL[def.tone]`, so a status has the same colour everywhere.
- "Not run", "no data" and "waiting" each get their own status and icon; none of them may fall back to success.
- A score or a probability is not a status: show the number (`pct()` for a probability) with a bar
  (`h-1.5 w-16 rounded-full bg-muted` + fill in `viz-1`), and the band's `SeverityBadge` only if bands are defined.
  Do not colour the number by threshold.
- Priority uses the severity scale. Do not create a second scale for it.
- **A phase or a category is not a status** when no value is better or worse than another (lifecycle stage,
  document type, cadence): a plain `Badge variant="outline"` (optionally with a muted icon), all values the same
  neutral look. Only use tones when the value tells the user whether to act.
- New data uses lower-case codes for severity and status (`critical`, `in_review`). Existing data keeps its codes, whatever their case;
  the badges accept both. The one map in `lib/status.ts` uses the codes as they are stored.

## Chart kit

`components/charts/chart-kit.tsx` (in the kit) holds `AXIS`, `GRID`, `CURSOR`, `BAR`, `LINE`, `VIZ`, `ChartFrame`,
`ChartTip`, `ChartLegend`. It is the only chart helper file of the app.

```tsx
<Panel title={t("ov.trend.title")} description={t("ov.trend.desc")} tip={…} loading={loading} skeletonClassName="h-[260px]">
  <ChartFrame label={t("ov.trend.aria")}>
    <ResponsiveContainer>
      <BarChart data={data}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="month" {...AXIS} />
        <YAxis {...AXIS} width={56} tickFormatter={(v) => compact(v)} />
        <Tooltip cursor={CURSOR} content={({ payload, label }) => <ChartTip title={label} rows={…} />} />
        <Bar dataKey="plan" {...BAR} fill={VIZ.main} />
        <Bar dataKey="actual" {...BAR} fill={VIZ.compare} />
      </BarChart>
    </ResponsiveContainer>
  </ChartFrame>
  <ChartLegend items={[{ label: t("plan"), color: VIZ.main }, { label: t("actual"), color: VIZ.compare }]} />
</Panel>
```

- Colour by meaning: plan / budget / forecast = `VIZ.main`; actuals = `VIZ.compare`; bridge steps = `VIZ.up` /
  `VIZ.down` between `VIZ.ref` totals; severity stacks = `SEVERITY[s].chart`; favourable / unfavourable =
  `VIZ.good` / `VIZ.bad`. More than five categories: show the top five and "Other" in `VIZ.ref`.
- Axis and tooltip values go through `lib/format.ts` and carry the unit. No vertical grid lines, no animation.
- The skeleton has the plot's height. Empty data is the panel's `empty` state, not an empty axis.
- A chart mark that stands for a list links to that list, filtered.
- Share bars in rows (ranked lists): track `h-1.5 rounded-full bg-muted`, fill in the series colour.
- Heat cells: `color-mix(in oklab, var(--viz-1) N%, var(--card))`, every cell also prints its value.
- For choosing the chart form, the `dataviz` skill applies; these tokens replace its placeholder palette.
- **Canvas renderers** (a network graph, a map) cannot use classes: read the tokens once per theme with
  `getComputedStyle(document.documentElement).getPropertyValue("--viz-1")` and re-read when the `dark` class
  changes. No hex literals in the style sheet of the renderer; list such files in `AUDIT_SKIP` only after that.

## Editable grid

Handsontable, skinned by the block at the end of `index.css` (it maps `--ht-*` to the tokens and defines
`dz-calc`, `dz-dirty`, `dz-total`).

```tsx
// components/grid/plan-grid.tsx: the app's one grid wrapper, lazy-loaded
<div className="dz-grid relative isolate w-full overflow-hidden rounded-md border">
  <HotTable themeName={dark ? "ht-theme-main-dark" : "ht-theme-main"} data={rows} columns={columns}
    rowHeights={29} columnHeaderHeight={32} height="auto" stretchH="all"
    fixedColumnsStart={keyCols} fixedRowsBottom={1}
    cells={(row, col) => ({ className: cellClass(row, col), readOnly: isCalc(row, col) })}
    afterChange={onChange} licenseKey="non-commercial-and-evaluation" />
</div>
```

- `dark` follows the `dark` class on `<html>` (a `MutationObserver` hook), so the grid switches with the theme.
- Excel behaviour is expected: range select, copy / paste from Excel, fill handle, undo / redo, Enter moves
  down, Tab moves right, a right-click menu in the UI language. Keys of stored rows are locked.
- Numbers are parsed in the UI language (`1.234,5`), right-aligned, `tabular-nums`.
- Every change goes to the draft store; nothing is written until the `SaveBar`.
- A small editable table (under ~30 cells, e.g. a settings list) may use plain inputs in a shadcn `Table`:
  `h-8 w-full rounded-sm border border-transparent bg-transparent px-2 text-right tabular-nums outline-none hover:border-border focus:border-ring focus:bg-background`,
  dirty `bg-dirty`, invalid `border-destructive bg-destructive/10`; arrows and Enter move, Esc reverts.

## Unsaved edits

```tsx
// in the page or the shell of an app with a draft store
useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (dirty) void save() }
  }
  const onLeave = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
  window.addEventListener("keydown", onKey); window.addEventListener("beforeunload", onLeave)
  return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("beforeunload", onLeave) }
}, [dirty, save])
```

- The draft lives above the routes; moving between tabs keeps it and the `SaveBar` follows.
- Changing the scope (version, period) with a draft opens `ConfirmDialog` ("n unsaved changes will be lost").
- Workflow buttons are disabled while there is a draft, with the reason in a tooltip.
- Autosave is only for things that are complete the moment they happen: a file upload, a switch. It shows its
  state next to the control (`Loader2` saving · `CheckCircle2 text-success` saved · `text-destructive` + "Try again").

## Timeline and comments

```tsx
<ol className="relative">
  {events.map((e, i) => (
    <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
      {i < events.length - 1 && <span className="absolute top-8 bottom-0 left-[13px] w-px bg-border" aria-hidden />}
      <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground [&>svg]:size-3.5", KIND_TONE[e.kind])}>
        <Icon />
      </span>
      <div className="min-w-0 pt-0.5 text-sm">
        <p><span className="font-medium">{e.actor}</span> {e.text}</p>
        <time className="text-xs text-muted-foreground" title={dateTime(e.at)}>{timeOrDate(e.at)}</time>
        {e.note && <p className="mt-1 rounded-md bg-muted px-2 py-1 whitespace-pre-line">{e.note}</p>}
      </div>
    </li>
  ))}
</ol>
```

- Oldest first, so it reads as the story of the record. Node tints follow the tones:
  detected `border-sev-critical/30 bg-sev-critical/10 text-sev-critical`, Orion `border-ai/30 bg-ai/10 text-ai-foreground`,
  status change `border-info/30 bg-info/10 text-info`, approved `border-success/30 bg-success/10 text-success`.
- Comments: the list first, the composer at the bottom (`Textarea` + `Button size="sm"`, ⌘ / Ctrl+Enter sends).
  A comment being sent shows at once with `border-dashed opacity-70`.

## Toasts and alerts

`<Toaster richColors position="bottom-right" />` once, in `main.tsx`.

| Situation | Use |
|---|---|
| A write finished | `toast.success(t("findings.assigned", { n, name }))` — past tense, with the count |
| A write failed | `toast.error(t("common.save_failed", { message }))` — one style; no separate `description` |
| Part of a bulk write failed | `toast.warning(t("bulk.partial", { ok, failed }))`, `duration: 12000` |
| Copied, exported | `toast.success(t("export.done", { file }))` |
| Something stays true until the user acts | `Alert` on the page: read-only reason, "results are out of date", validation list, sample data |
| A failure inside a dialog | text above the dialog footer |
| A page or panel could not load | `ErrorState` with "Try again" |

Alert tints: info `border-info/30`, success `border-success/40 text-success`, warning `border-warning/40 bg-warning/10`,
error `variant="destructive"`. An inline action in an alert is `size="sm" variant="outline" className="h-7 bg-background text-xs"`.

## Orion

- **Name:** "Orion" everywhere in the UI ("Ask Orion", "Explain with Orion"). The agent's own name is
  `AGENT_NAME` in `lib/app.ts` and is never shown. No model, vendor or database names in copy.
- **Ways in:** the header `OrionButton`; ⌘K ("Ask Orion: …"); "Ask Orion" on a head card or an `OrionCard`
  (passes that record's facts as `context`); an optional Orion tab.
- **Panel** (`OrionPanel`): right `Sheet`, `sm:max-w-lg`; four suggested questions; a removable context chip
  above the composer; user bubble `max-w-[85%] rounded-2xl rounded-br-md bg-muted px-4 py-2.5`; Orion's answer
  without a bubble, beside a `size-6 rounded-full bg-ai/15` avatar with `Sparkles`; a query-count pill while it
  works; Send / Stop; a one-line disclaimer.
- **Context:** `ask({ question, context, label })`. `context` is plain text with the facts the page already
  shows (scope, the record's fields, the numbers), built by a pure function in `lib/prompts.ts` and tested.
- **On pages** (`OrionCard`): `rounded-xl border border-ai/30 bg-ai/[0.06] p-4`, title, stored text, "Written by
  Orion · when · does not change data", a stale warning when the facts changed, "Regenerate".
- **Citation chips** in answers: `mx-0.5 inline-flex max-w-[18rem] items-center gap-1 rounded-md border border-ai/30 bg-ai/[0.07] px-1.5 py-px align-middle text-[11.5px] font-medium leading-5 hover:border-ai/60 hover:bg-ai/15`;
  each links to the record or the filtered list.
- **Teal is Orion and only Orion.** A rule-based summary, a scenario result or an "info" banner is neutral or `info`.
- Orion never writes. A suggestion it makes becomes a normal button the user presses, with the normal confirm.

## Copy and i18n

- Every string is a `dict` key with `tr` and `en`; components never contain literal UI text, and no
  `tx("tr", "en")` inline pairs. Keys are `area.name`; shared verbs are `action.*`.
- `lib/__tests__/dict.test.ts` (in the kit) checks that every entry has both languages with the same
  `{placeholders}`, and that copy says Orion and names no vendor or engine. Keep it passing.
- Sentence case in every label, heading, table head, badge and caption; no `uppercase` class anywhere. Buttons
  are verbs ("Save", "Submit", "Recompute"). The cancel button of every dialog is `action.cancel`.
- Say what happens and when: "When you save, results are recomputed (~1 min); the previous results stay visible until then."
- The app subtitle says what the app does and what it does not ("… does not change the budget").
- Business words in the UI; table names, transaction codes and view names only in tooltips and the guide's technical section.
- Bilingual data fields (`title_tr` / `title_en`) go through `localized(row, "title", lang)`.
- `<html lang>` follows the language; `document.title` is "Tab · App" (the shell sets it).

## Numbers

The examples use TRY; pass the app's `CURRENCY` (`lib/app.ts`).

| Value | Call | Turkish | English |
|---|---|---|---|
| count | `number(1234)` | `1.234` | `1,234` |
| money, full | `money(29143958, "TRY")` | `29.143.958 TL` | `TRY 29,143,958` |
| money, KPI / axis | `money(v, "TRY", { compact: true })` | `742,5 Mn TL` | `TRY 742.5M` |
| price | `money(5.61, "TRY", { digits: 2 })` + unit | `5,61 TL` /KG | |
| share | `pct(0.382)` | `%38,2` | `38.2%` |
| change | `signedPct(-0.12)` | `−%12,0` | `−12.0%` |
| difference of two shares | `points(0.031)` | `+3,1 puan` | `+3.1 pts` |
| difference in money | `signedMoney(12500, "TRY")` | `+12.500 TL` | `+TRY 12,500` |
| date | `date(v)` · `date(v, { short: true })` | `03.10.2026` · `3 Eki` | `Oct 3, 2026` |
| "computed at" | `timeOrDate(v)`, full `dateTime(v)` in the tooltip | `09:48` / `8 Eki 04:42` | |
| missing | any of the above | `—` | `—` |

`pct`, `signedPct` and `points` print fixed decimals (default 1; pass `0` for whole percents). An app adds its
own formatters (weekday, time of day, relative time) to `lib/format.ts` with the same optional `lang` argument.
Never `toFixed`, `toLocaleString`, a template like `%${x}` or a hard-coded locale in a component. Amounts in another currency show that
currency and the equivalent in the app's own ("0.036 EUR ≈ 0.04 USD").

## Data loading

- Hooks return `{ data, loading, error, reload }`; a reload keeps the old data on screen.
- A response applies only if it is the latest for the current scope; changing period or company quickly must
  never show the previous one's rows. `useAsync` drops late responses but keeps the old rows while it loads; for a scope change, put
  `key={scope}` on the page's content so it starts empty.
- Queries are keyed on the scope and on the last compute time, so a recompute refreshes every page.
- Session expiry (401) raises the `SessionBanner`; `ErrorState` then offers "Reload page" instead of "Try again".
- Each route is a lazy chunk; `RouteBoundary` catches a failed chunk after a new deploy and reloads.
