# Design standard

One look and one behaviour for every Datazone studio app. A user who knows one app should find the header, the
filters, the save button, the status colours and Orion in the same place, working the same way, in the next.

The standard is not a mood. Each need below has one answer; use it even when another answer would also look fine.
An app-specific variant is how the apps drifted apart. When a need has no answer here, take the closest recipe,
keep to the tokens and shared components, and say in your summary what you decided so it can be added.

## Start from the kit

`assets/scaffold/` is a complete working app: it type-checks, passes its tests and builds.

**First look: is `src/components/layout/app-shell.tsx` already there?** Then the app was created with the kit: skip steps 1
and 2. Do not copy it again, that would overwrite the app's own changes.

1. When rebuilding an app, first delete the old pages and components you will replace: leftovers break the type check. Copy
   `assets/scaffold/src/` over `studio/<alias>/src/`, keeping the paths. Keep the app's own `lib/datazone.ts` and `lib/utils.ts`, but patch `readError` (`build.md` → The SDK); `components/app-layout.tsx` is replaced by the kit's shell and can be deleted.
2. Merge `assets/scaffold/package.json` (dependencies, devDependencies, `overrides`, the `test` and `dev:mock` scripts) into the app's.
   Take `assets/scaffold/vite.config.js` for local preview against live data. Set `"baseColor": "neutral"` in `components.json`.
3. Set `lib/app.ts`: app key, default language (the users' language), currency, agent name. Fill `lib/dict-app.ts`.
4. Build once before adding pages: `npm install && npx tsc --noEmit && npx vitest run && npx vite build`.

The kit replaces the scaffold's look on purpose. Do not mix it with other starter tiles or layouts.

| Kit file | What it fixes for every app |
|---|---|
| `index.css` | all tokens, both themes, fonts, the grid skin |
| `lib/app.ts` | `APP_KEY`, `DEFAULT_LANG`, `CURRENCY`, `IS_MOCK`, `AGENT_NAME` — the only per-app constants |
| `lib/i18n.ts`, `dict.ts`, `dict-app.ts`, `lang.ts` | `t("area.key", vars)`, Turkish + English side by side |
| `lib/format.ts` | every number and date: `number`, `decimal`, `compact`, `money`, `signedMoney`, `pct`, `signedPct`, `points`, `date`, `dateTime`, `timeOrDate`, `monthLabel`, `duration` |
| `lib/resources.ts`, `api.ts`, `objects.ts`, `data.ts` | endpoints and objects by name; `ep()` / `act()` with the cache handled; list, create, update and history of object records; `useAsync`, `num`, `str`, `bool` |
| `lib/url.ts`, `lib/status.ts`, `lib/insight.ts` | list state in the URL; one status map per vocabulary; Orion's stored text |
| `lib/scope.ts` | `SCOPE_KEYS`, `scopeSearch`: the app-wide scope every link keeps |
| `lib/theme.ts`, `me.ts`, `session.ts`, `agent.ts`, `xlsx.ts` | theme switch, signed-in user, session expiry, Orion transport, Excel export |
| `components/layout/` | `AppShell` (+ `useCrumb`), `nav.ts` (tabs), `header-controls`, `CommandPalette`, `ContextStrip` |
| `components/common/` | `PageHeader`, `Panel`, `KpiCard` / `KpiRow`, `StatusBadge`, `SeverityBadge`, `InfoTip`, `ValueChip`, `EntityTag`, `Pager`, `SaveBar`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `PageSkeleton`, `RouteBoundary`, `SessionBanner` |
| `components/common/list-bits.tsx` | `SearchInput`, `MultiFilter`, `ClearFilters`, `SortHead`, `rowLink`, `useListBack` |
| `components/orion/`, `context/orion-context.tsx` | `OrionPanel`, `OrionCard`, `AskOrion`, `useOrion().ask(…)` |
| `components/charts/chart-kit.tsx` | `AXIS`, `GRID`, `BAR`, `LINE`, `VIZ`, `ChartFrame`, `ChartTip`, `ChartLegend` |
| `App.tsx`, `main.tsx`, `pages/not-found.tsx` | lazy routes inside the shell, provider order, toaster |
| `lib/__tests__/` | dictionary parity and format tests; keep them, add the app's own |

`components/ui/` in the kit holds the shadcn components it uses, already fixed for this stack; add others with the
CLI, then pin the exact versions in `package.json` and check that Radix is there once, as `radix-ui`. An editable grid also needs `handsontable` + `@handsontable/react-wrapper` (check the licence first).

The app's own components go in `components/app/`, its pages in `pages/`. `npm run dev:mock` runs the app on the fixtures in
`dev/mock.ts`, for a first look before anything is deployed.

Build pages from `pages.md`; take recipes (filters, tables, forms, charts, grids) from `patterns.md`.

## Principles

1. **Answer first, evidence after.** A page opens with the conclusion (a sentence, a KPI row, a status), then the proof.
2. **Every number carries its context:** a unit, what it is compared with, and an `InfoTip` on its label.
3. **A neutral canvas; colour only with a meaning.** Never colour alone: status and severity are icon + label + colour.
4. **Everything a user can point at has a URL.** Scope, filters, sort, page, selected record and open tab are query parameters.
5. **States are honest.** Loading keeps the final size. Old results stay visible while new ones compute. "Not checked" never looks like "passed". An error says what to do.
6. **Writes are explicit.** Edits are a visible draft until saved; destructive and workflow steps are confirmed; the app says what a save triggers and when it takes effect.
7. **Orion assists; it does not decide.** It reads and explains, is always teal with `Sparkles`, and never changes data.
8. **Two languages, formatted exactly,** in every app (the kit ships Turkish and English), through `lib/format.ts` and `lib/dict.ts`.
9. **Codes are mono, names are prose; amounts are never mono.** `1000 · Sample Ltd` via `EntityTag`.

## The standard: one answer per need

| Need | The one way | Not |
|---|---|---|
| Card surface | shadcn `Card` (`rounded-xl border shadow-sm`); a page block is `Panel` | hand-written `rounded-lg border bg-card p-5`, `shadow-xs` |
| Page wrapper | `<div className="flex flex-col gap-4">`; dashboards `gap-6` | child margins (`mb-8`), `space-y-10` |
| Page title | `PageHeader` → `h2 text-lg font-semibold tracking-tight`, subtitle, actions right. The `h1` is the app name, in the shell | an inline `h2`, a per-page `h1` |
| Back from a detail page | `const back = useListBack("/findings")` at the top, then `PageHeader back={{ to: back, label: <list tab name> }}` (returns to the list as it was left) plus the breadcrumb leaf (`useCrumb(leaf, id)`) | a ghost icon button, a back link that drops the filters |
| KPI | `KpiRow` of `KpiCard` (value `text-2xl`, `help` required), 4 per row, `five` for 5 | local tile components, `text-[2rem]`, `gap-3` |
| Status | one map per vocabulary in `lib/status.ts` (`Record<Status, StatusDef>`) → `StatusBadge` | per-status colour tokens, tone maps inside components, badges without an icon |
| Severity | `SeverityBadge` / `SeverityIcon`, tokens `sev-*` | a second severity scale |
| AI | the name is **Orion**; `ai` token; header `OrionButton` + right `Sheet` (`sm:max-w-lg`); `OrionCard` on pages | "… Assistant / Bot" in the UI, `chart-2`, `info`, violet or blue for AI, a tab as the only way in |
| Filters, sort, page, open tab | `useSearchParams`, written with `{ replace: true }`; changing a filter resets the page. Opening a record or a chat is a normal navigation (push) | `useState` |
| A filter with several values | `MultiFilter` (repeated key: `?status=A&status=B`); `Select size="sm"` only when exactly one value makes sense | a single-select for status or severity |
| Routes and query keys | English, lower-case (`/findings/:id`, `?q=&status=&page=`); labels come from the dictionary | Turkish slugs, mixed languages |
| Search box | `SearchInput` (`h-8`, icon, clear, 300 ms debounce into `?q=`) | `h-9`, `rounded-full`, hand-written debounce |
| Segmented choice | `ToggleGroup variant="outline" size="sm"`, items `px-3 text-xs` | hand-rolled pill groups |
| Table | shadcn `Table className="text-[13px]"` in `Card className="gap-0 overflow-hidden py-0"`, header `bg-muted/40 text-xs`, `SortHead`, numbers `text-right tabular-nums`, `Pager` in the card footer, 50 rows | raw `<table>`, uppercase heads, centred pagers |
| Row → detail | `<TableRow {...rowLink(navigate, to, search)}>`: the whole row navigates, ⌘-click opens a tab, Enter works | only the id is a link |
| Dialog or sheet | `Dialog` to decide or enter up to ~6 fields (`sm:max-w-md`, `lg` for two columns); `Sheet` to look at something without leaving (`sm:max-w-3xl`) or a long form (`sm:max-w-lg`) | sheets for confirms, dialogs for previews |
| Dialog footer | ghost "Cancel" then the action, named with its verb; `ConfirmDialog` for workflow and destructive steps | outline cancel, "OK / Yes", `window.confirm`, `window.prompt` |
| Feedback after a write | `toast.success(t("x.saved", vars))`; `toast.error(t("common.save_failed", { message }))` | silent saves, green inline text, two toast styles |
| A condition that persists | inline `Alert` (read-only reason, needs recompute, validation list) | a toast |
| Unsaved edits in a grid or across many rows | `SaveBar` under the tabs: count · ghost Cancel · primary "Save (n)" · ⌘S, plus a `beforeunload` guard | sticky bottom bars, save buttons in page headers, autosave of typed values |
| One record's form (decision form in the rail, a card's edit mode) | its own primary "Save", disabled until something changed, ghost "Cancel" while dirty; no `SaveBar` | a second save path for the same fields |
| Control size | `size="sm"` / `h-8` in the header, filter bars and toolbars; default size inside forms | mixed sizes in one row |
| Dirty / invalid cell | `bg-dirty` + `border-l-2 border-dirty-border` · `border-destructive bg-destructive/10` | `bg-warning/20`, chart colours |
| Loading / empty / error | `Panel` props, `PageSkeleton`, `EmptyState` (icon, title, why, what to do), `ErrorState` with retry | bare `<p>` messages, spinners that change the layout |
| Charts | recharts through the app's one `chart-kit.tsx` (see patterns), `viz-*` tokens | several chart helper files, `chart-1…5` for meaning, HTML bar charts |
| Error colour | `destructive` | `error` |
| Disabled action | keep it visible, wrap in `Tooltip` with the reason (`<span tabIndex={0}>` around the button) | hiding it, disabling without a reason |

## What each page must contain

A page is finished when every slot is filled. If an app has no use for one, say so in the summary.

| Page | Required slots |
|---|---|
| Overview | the answer sentence with `ValueChip`s · `KpiRow` (each with `help`, `hint`, `to`) · `OrionCard` brief (above or below the KPIs) · "needs attention": the top items, linking to their pages · 2–4 panels that each answer a question |
| List | count · search · `MultiFilter`s and sort in the URL · whole-row link · `Pager` · filtered empty state · export |
| Detail (own URL) | headline sentence · status and severity · fact row (amount, count, due, owner) · `OrionCard` · evidence with **expected and actual** · how it was calculated · decision form · history |
| Settings | what each value does · when it takes effect · who changed it last · `SaveBar` |
| Guide | one section per screen · how the numbers are calculated · data sources |

## Shell

```
[session expired] [sample data]                                                    ← banners, above the header
┌ header: sticky top-0 z-30 h-14 border-b bg-background/95 backdrop-blur, max-w-[1440px] ─────────────────────┐
│ [logo h-6] │ App › Tab › Record        [scope selects] [Search ⌘K] [✦ Orion] │ [TR|EN] ☾ (AB)                │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
  h1  text-2xl font-semibold tracking-tight      app name
  p   mt-1 max-w-3xl text-sm text-muted-foreground   one sentence: what it does, and what it does not
  Tabs mt-5 (NavLinks; the row scrolls on a phone)
  ContextStrip (only when results come from a compute step)
  main max-w-[1440px] px-4 py-6 md:px-6          the page: PageHeader, then content
```

- **Scope** (period, company, version) lives in the header and in the URL; list its keys in `SCOPE_KEYS` so every
  tab, crumb and palette link keeps it. Selects are `SelectTrigger size="sm"`.
- **Tabs:** overview first, work lists next, set-up (rules, settings) after, guide last. At most eight.
- **A branch build** shows the orange preview tag and a 2 px top border; local fixtures show the sample-data banner. Both are built in.
- **Phone:** breadcrumb shows the leaf only; scope selects move under the title; language toggle moves to the tab row.

## Colour

| Token | Means | Never |
|---|---|---|
| `ai`, `ai-foreground` | Orion: its button, panel, cards, citation chips | anything a rule or a query computed |
| `sev-critical / high / medium / low` | severity of a finding | status, charts of other things |
| `success` | done, approved, passed, favourable | decoration |
| `warning` (`warning-foreground` for small text) | needs attention: stale, waiting, in review, preview build | errors |
| `destructive` | failed, invalid, rejected, delete, unfavourable | warnings |
| `info` | neutral "in progress / open / new" | AI, links |
| `viz-1 / viz-2 / viz-up / viz-down / viz-ref / viz-grid` | chart marks: main series (plan, forecast) / comparison (actual) / increase / decrease / reference / grid | UI chrome |
| `dirty`, `dirty-border`, `calc` | edited cell, its edge, calculated read-only cell | anything outside an editable grid |
| `chart-1…5` | untouched shadcn defaults; do not assign meanings to them | status, AI |

Tints are `border-x/30 bg-x/10 text-x` (text `text-foreground` on `warning` and `info`). New colours are added in
`index.css` in both themes with their `--color-*` line, never as hex or Tailwind palette classes in components.

## Behaviour that must match

- **Orion:** `useOrion().ask({ question, context, label })` always opens the side panel and sends the question,
  with the facts on screen as `context` (`AskOrion` is the button for it). Stored text goes in an `OrionCard`
  with when it was written. UI copy never names a model, a vendor or a database.
- **Recompute:** previous results stay on screen; the strip counts seconds; no invented percentages.
- **Keyboard:** ⌘K palette, ⌘S saves, Esc reverts a cell, Enter sends in Orion, every control has a visible focus ring.
- **Responsive:** check 1440, 1280, 768, 390. Grids drop to one column, wide tables scroll inside their card
  (`overflow-x-auto`) and hide secondary columns (`hidden md:table-cell`), the page itself never scrolls sideways.
- **Copy:** sentence case everywhere, no uppercase labels; buttons are verbs; business words, not system words; an empty state says why it is empty and what to do next.

## Before you ship

1. Run `scripts/audit.sh` (what is wrong) and `scripts/depth.sh` (what is missing), as shown in SKILL.md. Read every line; fix it or be able to say why it stays.
2. Every number has a unit and a reference; every KPI has `help`.
3. Every status and severity shows icon + label; unknown values do not crash.
4. Reload, back button and a pasted link reproduce the same view.
5. Loading, empty, error and read-only states of each page, without layout jumps.
6. 1440 and 390 px, light and dark, both languages, no console errors, no sideways page scroll.
7. `npx tsc --noEmit && npx vitest run && npx vite build`.

Labels in the examples are English; the app takes them from the dictionary in the user's language.
