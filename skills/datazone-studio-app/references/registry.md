# The kit and its registry

The design kit is a shadcn registry in the public repository `datazoneco/datazone-skills`. **Install its files with the
command below.** Do not open the source to retype it: the command writes the exact files and pins their packages. After
installing, read only the file you are about to use or change.

```bash
cd studio/<alias>
npm_config_save_exact=true npx -y shadcn@4.24.1 add datazoneco/datazone-skills/<item> -y </dev/null
git status --short
```

- **Always run `git status` afterwards.** When a file exists with other content, the command asks before overwriting. With
  `</dev/null` it stops there: it can exit with 0 and no file written. Without it, it waits forever.
- **Nothing written, because the app changed a shared file?** Commit, run the command again with `--overwrite`, then restore the
  app's version of that file: `git diff --stat`, and `git checkout -- <file>` for each file that should stay the app's own.
- `npm_config_save_exact` keeps the versions exact; without it `package.json` gets `^` ranges. `starter` does not need it:
  it brings the whole `package.json`, and an `.npmrc` with the same setting.
- **It needs a shell with npm and access to GitHub.** If you have the tool `install_ui_component` (Orion does), use it for every
  install on this page instead: `install_ui_component(names=["kpi-card"], app_path="studio/<alias>")`. It keeps files the app has
  changed and names them, so there is no `git status` step. `list_ui_components` lists the items.
- Find items with `npx -y shadcn@4.24.1 search datazoneco/datazone-skills -q "<word>"`. For another version, append a branch
  or tag and quote it: `'datazoneco/datazone-skills/kpi-card#my-branch'`.

## Which command

| The app | Do |
|---|---|
| just created | Look for `src/components/layout/app-shell.tsx`: current Datazone versions create the app with the kit. Only when it is missing: `starter` (below) |
| has `src/components/layout/app-shell.tsx` | it has the kit. Install single items only when their file is missing |
| has its own pages but not the kit | `app-base` (below), then `migration.md` |

**New app that came without the kit** (an older Datazone version; with Orion's tool, use `app-base`, `overwrite=true`):

```bash
cd studio/<alias>
npx -y shadcn@4.24.1 add datazoneco/datazone-skills/starter -y --overwrite </dev/null
rm -f src/components/app-layout.tsx
npm install && npx tsc --noEmit && npx vitest run && npx vite build
```

Then set `lib/app.ts` (app key, default language, currency, agent name), `lib/dict-app.ts` and `components/layout/nav.ts`.

**Existing app without the kit:** commit first, because this replaces `main.tsx`, `index.css` and any file with the same path.

```bash
npm_config_save_exact=true npx -y shadcn@4.24.1 add datazoneco/datazone-skills/app-base -y --overwrite </dev/null
git diff
```

It leaves `App.tsx`, `lib/datazone.ts` and `lib/utils.ts` alone. Bring back what was the app's own in the diff. Then: wrap the
routes in `AppShell` (`App.tsx`), patch `readError` (`build.md` → The SDK), add `@types/react` (`build.md` → The workflow), and add
the scripts `"test": "vitest run"` and `"dev:mock": "VITE_MOCK=1 vite --port 5299 --strictPort"`. Old pages and components you
replace must be deleted, or they break the type check.

## Need → item

An item brings the kit files it imports. It never writes the files an app fills in: `index.css`, `lib/app.ts`,
`dict-app.ts`, `resources.ts`, `scope.ts`, `status.ts`, `datazone.ts`, `utils.ts`, `components/layout/nav.ts`, `dev/mock.ts`.

| Need | Item | Gives you |
|---|---|---|
| Page title, back link, actions | `page-header` | `PageHeader` |
| Card block, info tooltip, value chip, entity tag, pager, save bar | `bits` | `Panel`, `InfoTip`, `HelpLink`, `ValueChip`, `EntityTag`, `Pager`, `SaveBar` |
| KPI tiles | `kpi-card` | `KpiCard`, `KpiRow` |
| Status, severity | `status-badge` | `StatusBadge`, `SeverityBadge`, `SeverityIcon` |
| Search, filters, sortable header, row link | `list-bits` | `SearchInput`, `MultiFilter`, `ClearFilters`, `SortHead`, `rowLink`, `useListBack` |
| Filters, sort and page in the URL | `url` | `useUrlState` |
| Confirm a destructive or workflow step | `confirm-dialog` | `ConfirmDialog` |
| Empty, error, loading | `empty-state`, `error-state`, `page-skeleton` | `EmptyState`, `ErrorState`, `PageSkeleton` |
| Charts | `chart-kit` | `AXIS`, `GRID`, `BAR`, `LINE`, `VIZ`, `ChartFrame`, `ChartTip`, `ChartLegend` |
| Orion on a page | `orion-card`, `ask-orion` | `OrionCard`, `AskOrion` |
| Orion chat | `orion-panel`, `orion-context` | `OrionPanel`, `useOrion().ask(…)` |
| Orion's stored text | `insight` | `useInsight` |
| Header, tabs, breadcrumb | `app-shell`, `header-controls`, `context-strip`, `command-palette` | `AppShell`, `useCrumb`, `ContextStrip`, `CommandPalette` |
| Endpoints, actions, records | `api`, `objects`, `data` | `ep()`, `act()`, `listInstances`, `createInstance`, `updateInstance`, `instanceHistory`, `useAsync`, `num`, `str`, `bool` |
| Numbers and dates | `format` | `number`, `decimal`, `compact`, `money`, `signedMoney`, `pct`, `signedPct`, `points`, `date`, `dateTime`, `timeOrDate`, `monthLabel`, `duration` |
| Text in the user's language | `i18n` | `useT`, `t("area.key", vars)`, `localized` |
| Excel export | `xlsx` | `downloadXlsx` |
| Tokens, both themes, fonts | `tokens` | `index.css` (replaces the app's: commit first, `--overwrite`) |
| A shadcn component | its name: `button`, `table`, `sheet`, `toggle-group`, … | already fixed for this stack |

A shadcn component the kit does not have comes from the official registry: `build.md` → UI components and styling.

`lib/__tests__/` (in `starter` and `app-base`) holds dictionary and format tests: keep them and add the app's own.
