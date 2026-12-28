# Bringing an existing app to the standard

Use this to review an app against the standard or to migrate one. For a review, run the audit script, read
the hits, then walk each screen against its page type in `pages.md`; report findings most important first
(AI identity and tokens, status handling, routes and URL state, shared components, then details). Work in the order below: each step is a
commit that leaves the app working, and the early steps make the later ones mechanical.

Contents: [Order of work](#order-of-work) · [Audit script](#audit-script) · [Rename table](#rename-table) · [What may stay different](#what-may-stay-different)

## Order of work

An app that has the kit (`src/components/layout/app-shell.tsx` exists) already has steps 1–3: do not replace its files. Run
the two scripts, and start at step 4. For any other app, `app-base` from `registry.md` installs the files of steps 1–4; then go
through the steps to move the app's code onto them.

1. **Tokens.** Replace `src/index.css` with the kit's; keep app-only additions (a heat-map scale) at the end, in
   both themes. Apply the rename table. Build; check both themes.
2. **Lib.** `lib/app.ts`, `format.ts`, `i18n.ts` + `dict.ts`, `lang.ts`, `theme.ts`. Move every inline string and
   every local number formatter onto them. Keep the app's existing storage keys only if users would lose a
   saved choice that matters; otherwise use `APP_KEY`.
3. **Shell.** `components/layout/*` and `main.tsx`. Routes and tabs move into `nav.ts`; scope selectors go into
   the shell's `scope` slot and their keys into `SCOPE_KEYS`.
4. **Shared components.** Swap local copies for `components/common/*`: page titles → `PageHeader`, cards →
   `Card` / `Panel`, KPI tiles → `KpiCard`, status pills → one `lib/status.ts` + `StatusBadge`, pagers → `Pager`,
   confirms → `ConfirmDialog`. Delete the local copies.
5. **Orion.** Rename in the UI, move to the `ai` token, one panel (`OrionPanel`), one card (`OrionCard`), a
   header button. An app with a richer chat (history, citations, charts in answers) keeps its transport and
   message renderer but takes the names, colours, sizes and entry points.
6. **Behaviour.** Filters into the URL; whole-row navigation; `SaveBar` for drafts; toasts for writes; English
   routes and query keys (add redirects from the old paths for one release).
7. **Detail pages last:** head card, rail order, documents in a sheet. This is the only step that moves things around on screen.
8. **Check** with the "Before you ship" list, in every language the app offers, at 1440 and 390, light and dark.

Do not mix a migration step with a feature change. Do not restyle screens "while there" beyond the standard.

## Audit script

```bash
bash <this skill>/scripts/audit.sh "studio/<alias>/src"
AUDIT_MIGRATION=1 bash <this skill>/scripts/audit.sh "…/src"     # also: tokens from the rename table, non-English routes and query keys
AUDIT_MAX=40 AUDIT_SKIP='components/graph/' bash <this skill>/scripts/audit.sh "…/src"     # more lines per check; leave paths out
```

It prints, per rule, the lines to look at and what the standard uses instead; the kit itself prints none.
It excludes `components/ui`, tests, the logo and the kit's own shared components.

- A hit is a place to read, not a verdict. Known harmless hits: the bulk bar's `rounded-xl border bg-card`,
  `shadow-xs` on an input-like composer, a form field's local state named `tab` or `view`.
- It cannot see what is missing. Check by eye: every `KpiCard` has `help`; every list reads its filters from
  `useSearchParams`; a detail page's open tab and open document are in the URL; there is one chart helper file
  and one grid wrapper; the header has the Orion button; `document.title` changes with the tab; statuses have
  icons; `lib/format.ts` takes the UI language (an app's own `format.ts` may know one language only).
- With `AUDIT_MIGRATION=1` it knows a short list of Turkish route words; read `App.tsx` for any other non-English path.

## Rename table

Names seen in apps built before the kit. Use the rows that match; an app may have other names for the same thing.

| Old | New |
|---|---|
| `--viz-budget`, `--plan`, `--chart-bar` | `--viz-1` (`VIZ.main`) |
| `--viz-actual`, `--actual` | `--viz-2` (`VIZ.compare`) |
| `--error`, `text-error`, `border-error/30` | `destructive` |
| `--accent-orion`, `--accent-orion-foreground`, `info` or `chart-2` when it marks AI | `--ai`, `--ai-foreground` |
| `--info` defined as teal / `var(--chart-2)` | the kit's blue `--info`; AI uses moved to `ai` |
| `--status-draft` · `-submitted` · `-approved` · `-revision` · `-not-started` (+ `-soft`) | tones `info` · `warning` · `success` · `danger` · `neutral` through `lib/status.ts` |
| `--warning-soft` | `bg-warning/15` |
| `--brand`, `--brand-foreground`, `--brand-soft` | delete (the logo carries its own colours) |
| `--hm-neg` / `--hm-pos` / `--hm-mid` | keep as an app-only diverging scale, at the end of `index.css` |
| `--text-headline` | `text-2xl` |
| `rounded-lg border bg-card p-5`, `rounded-xl border bg-card p-5 shadow-xs` | `Card` / `Panel` |
| `PageTitle`, inline `h2` + `p`, per-page `h1` + `PageHeader(description)` | `PageHeader` (`subtitle`) |
| `KpiTile`, local `Tile`, `KpiCard` without `help` | `KpiCard` in `KpiRow` |
| `Section` + `SectionHeader` | `Panel` |
| `ErrorNote`, bare `text-sm text-destructive` for a failed load | `ErrorState` / `Panel error` |
| `PageState`, `AsyncView` | `Panel` states, `PageSkeleton`, `ErrorState` |
| `PlanBar`, sticky bottom `PreviewBar`, "Save (n)" in a page header | `SaveBar` |
| `AssistantPanel`, `AssistantSheet`, `useAssistant().openWith`, `openOrion(…)` | `OrionPanel`, `useOrion().ask` |
| `AiCard`, `AiExplanationCard`, `CfoBriefBanner`, `InsightBanner`, `AiBriefHero` | `OrionCard` |
| `AssistantButton` | `OrionButton` |
| `formatTRY`, `formatCompactTRY`, `formatCurrency`, `eur` | `money` |
| `formatDeltaPct` · `formatShare` · `formatPoints` · `formatPercent` | `signedPct` · `pct` · `points` · `pct` |
| `formatDateTime` · `formatTimeOrDate` · `formatDate` | `dateTime` · `timeOrDate` · `date` |
| `t.camelKey` objects, `tx(tr, en)`, `{ tr: {…}, en: {…} }` area blocks | `t("area.key")` with `{ tr, en }` per key |
| `link(path)` helpers, `sharedSearch` | `SCOPE_KEYS` + `scopeSearch` (`lib/scope.ts`) |
| hand-written search box + debounce, sort header buttons, row `onClick` | `SearchInput`, `SortHead`, `rowLink` |
| header chip with data freshness and "Recompute" | `ContextStrip` in the shell's `strip` slot |
| same-named local formatters with other signatures (`money(v)`, `date(v, fmt)`) | the kit's signatures; fix the call sites |

## What may stay different

The standard fixes what users meet in every app. These are the app's own and need no alignment:

- the domain vocabulary, the statuses themselves (their tones and icons follow the table), the tabs;
- extra tokens for a domain scale (a diverging heat map), added at the end of `index.css` in both themes;
- the data layer (custom hooks or TanStack Query), as long as hooks expose `data / loading / error / reload`;
- Orion's transport and answer extras (history, citations, charts in answers) and a docked panel at `xl` when
  the app is used with Orion open all day — the name, colour, entry points and message styles do not vary;
- container queries instead of viewport breakpoints inside content that sits beside a docked panel;
- domain page types from `findings-apps.md`, `control-apps.md` and `monitoring-apps.md`.
