# Page types

Every page is one of these. The shell gives the max width and padding; a page starts with
`<div className="flex flex-col gap-4">` (overview: `gap-6`) and a `PageHeader`. Examples use placeholders
(`1000 · Sample Ltd`, `F-0142`); never put customer data in fixtures you share.

Contents: [Overview](#overview) · [List](#list) · [Detail](#detail) · [Editable grid](#editable-grid) ·
[Settings](#settings) · [Workflow record](#workflow-record) · [Guide](#guide) · [Orion page](#orion-page)

## Overview

The first tab. Read top to bottom, it answers "how are we doing, and where should I look".

```tsx
<div className="flex flex-col gap-6">
  <PageHeader title={t("tab.overview")} subtitle="September 2026 · all companies" help="overview" actions={…} />
  <Card><CardContent className="text-lg leading-relaxed text-balance">{answer}</CardContent></Card>
  <OrionCard title={t("ov.summary")} text={summary} generatedAt={…} request={{ question, context, label }} />
  <KpiRow>…four KpiCards…</KpiRow>
  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">…Panels with charts and tables…</div>
    <aside className="flex min-w-0 flex-col gap-4">…"needs attention" Panel…</aside>
  </div>
</div>
```

1. **Answer first.** A `Card` in neutral colours with the computed answer sentence, its numbers as `ValueChip`s; up to four more
   lines (icon + bold label + sentence) where they help. It is computed, so it is always there and never teal. The
   `OrionCard` with Orion's stored brief comes under it or beside it and adds the reasons; it does not repeat the sentence.
2. **KPI row.** Four `KpiCard`s (five with `<KpiRow five>`). Each: label + `help`, value with its unit, a
   reference line (`hint`), a `delta` when there is a comparison, `to` + `toLabel` when a list sits behind it.
   Tone the value only when it means something (`tone="critical"` when findings > 0).
3. **Panels.** One question per `Panel`: a title that names the question ("Where is the risk?"), one muted line, the
   chart or table, and a link into the filtered list. Charts follow `patterns.md` → Chart kit.
4. **Needs attention.** The top 5–8 items of the main work list, as rows that link to the detail page:
   `group block rounded-lg border p-3 transition-colors hover:bg-muted/50`, with `SeverityBadge` or
   `StatusBadge`, `EntityTag`, one sentence, the amount right-aligned. Ends with "Open all (n)".
5. Loading: `<PageSkeleton kpis={4} rows={6} />` for the first load; per-panel skeletons after that.

The answer sentence, the KPI row, the Orion brief and "needs attention" are required (`design.md` → What each page must contain). A
small app may have a single full-width `Panel` under the KPIs; the two-column grid is for three panels or more. On fixtures, an `OrionCard` with no stored text
shows its "Explain with Orion" button; do not put invented text in teal.

## List

The work list: findings, cases, rules, submissions, documents.

```tsx
<div className="flex flex-col gap-4">
  <PageHeader title={t("tab.findings")} count={t("list.count", { n: total })} subtitle={…} help="findings"
    actions={<><ExportButton /><Button size="sm"><Plus />{t("findings.new")}</Button></>} />
  <SummaryStrip />          {/* optional: status counts that toggle the status filter */}
  <FiltersBar />
  <Card className="gap-0 overflow-hidden py-0">
    <Table className="text-[13px]">…</Table>
    <Pager page={page} pages={pages} summary={`${from}–${to} / ${total}`} onPage={setPage} />
  </Card>
  <BulkBar />               {/* only when rows are selected */}
</div>
```

- **Header actions:** outline buttons first, the one primary action last. Excel export is an outline button with
  `FileSpreadsheet` ("Export to Excel"); it exports the filtered list, not the page: call the endpoint page by page (500 rows, same filters) up to a stated maximum such
  as 10,000, then `downloadXlsx` from `lib/xlsx.ts`. Say so when the maximum cuts the list.
- **Summary strip (optional):** counts per status as one segmented card:
  `grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-sm sm:grid-cols-3 xl:grid-cols-6`,
  tiles `flex min-w-0 flex-col items-start bg-card px-4 py-3 text-left`, value `text-2xl font-semibold tracking-tight tabular-nums`,
  active tile `bg-muted shadow-[inset_0_-2px_0_var(--color-foreground)]`. Clicking a tile toggles that filter.
- **Filter bar:** `flex flex-wrap items-center gap-2`, in this order: `SearchInput`, `MultiFilter`s (status
  first), single-value `Select`s (`SelectTrigger size="sm"`, widths `w-40`…`w-52`), switches, then `ClearFilters`.
  A filter that is set is marked with `FILTER_ACTIVE`. Severity is a multiple `ToggleGroup variant="outline" size="sm"`
  whose items carry the `SeverityIcon` (or a `MultiFilter` when space is short). More than six filters: the six
  most used stay in the bar, the rest go in a "More filters (n)" `Popover` at the end. All of it lives in the
  URL (`patterns.md` → URL filters).
- **Default sort:** the order that puts what needs attention first (severity, then amount, or due date ascending).
- **Table:** `patterns.md` → Table. Two-line cells are fine (`EntityTag` above a muted sentence). The amount
  column is last before any row action, `text-right font-medium tabular-nums`.
- **Card feed** (when each item is a sentence, not a row): `grid gap-4 md:grid-cols-2 xl:grid-cols-3` of cards,
  grouped under a header (icon, name, count, total, one line), 24 per page, same `Pager`.
- **Empty:** the card stays; `EmptyState` (with an icon) takes the place of the table. With filters set it says
  "No records match these filters" and offers "Clear filters"; with none it says why the list is empty.
- **Refetching:** keep the previous rows at `opacity-60 transition-opacity`; never blank the table.

## Detail

One record: a finding, a case, a rule, a control result.

```tsx
const back = useListBack("/findings") // a hook: at the top of the component, before the loading and error returns

<div className="flex flex-col gap-4">
  <PageHeader back={{ to: back, label: t("tab.findings") }} title={`${row.id} · ${row.supplierName}`} />
  <HeadCard />
  <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
    <div className="flex min-w-0 flex-col gap-4">…evidence, in order…</div>
    <aside className="flex min-w-0 flex-col gap-4">…decision, Orion, related…</aside>
  </div>
</div>
```

- The title is plain text, "code · name" (an `EntityTag` there would render at code size). Call
  `useCrumb(row ? <EntityTag code={row.id} name={row.name} /> : null, row?.id)` so the breadcrumb shows the record.
- Two kinds of record use this page. A **finding** (something a rule detected) leads with a sentence. A
  **master record** (a case, a supplier, a contract) leads with its name; its head card has no headline
  sentence: badges, then the fact row. Its editable fields sit in a "Details" card with an edit mode.
- **Head card** (`Card className="gap-4"`, content `px-5`):
  1. meta row `flex flex-wrap items-center gap-2 text-sm text-muted-foreground`: `SeverityBadge`, `StatusBadge`, kind, id in `font-mono text-xs`;
  2. the **headline sentence** `text-xl leading-snug font-semibold tracking-tight text-balance lg:text-2xl` — what was found, in words;
  3. entity pills `inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border bg-background px-2.5 text-xs` holding `EntityTag`s;
  4. fact row `flex flex-wrap gap-8 border-t pt-4`: value `text-2xl font-semibold tabular-nums` with unit, label `text-sm text-muted-foreground` naming the reference ("threshold 5,000,000");
  5. action strip `flex flex-wrap items-center gap-2 border-t pt-3`: actions on the left (assign, export, and
     the workflow buttons when there is no decision form in the rail), `<AskOrion className="ml-auto" request={…} />` on the right.
     A decision is made in one place: either buttons here or the form in the rail, never both.
- **Main column, in this order:** what changed (the chart that proves the headline, with a caption sentence;
  leave it out when the record has no series to show) →
  context (`dl grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2`, `dt text-xs text-muted-foreground`) → evidence
  table → **"How was this calculated?"** (a `<details>` card, loaded on first open: inputs, numbered steps
  `ol divide-y rounded-md border` with rows `grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-x-3 px-3 py-1.5 text-sm`,
  thresholds applied, source rows with their own `Pager`, Excel export). It is required whenever a rule or a
  model computed the headline number; a record that only states facts does not need it.
- **Decision form:** a `Panel` with the status `Select`, a note `Textarea` and its own primary "Save"
  (disabled until something changed; ghost "Cancel" appears while dirty). Controls are default size. A change
  that closes or reopens the record (approve, reject, reopen) goes through `ConfirmDialog`, and reject / reopen
  require the note; other changes save directly. Success is a toast; the history below the form gains a line.
- **Editing the record's own fields:** the "Details" card has an "Edit" button; in edit mode the `dl`
  becomes the form (same grid), with "Cancel" and "Save" at the bottom right of the card.
- **A score or probability** from a model (win probability, risk score) is a computed number: show it in the
  fact row or a neutral `Panel` as the number with a bar or gauge in `viz-1`, not inside an `OrionCard`. Only
  text Orion wrote is teal.
- **When the decision is a plan** (send stock, move budget, reschedule), the form is wider than a status: a small table with
  one editable quantity per line, prefilled with the proposal; the limit beside it (free stock, remaining budget); the
  alternatives as a `RadioGroup` (`npx shadcn add radio-group`), each with its cost and date; and a sentence with the effect of the current values. It goes
  in the main column as a `Panel`, above the evidence. The action checks the limits again on the server.
- **Right rail, top to bottom:** the decision form (history below it) → `OrionCard`
  with the stored explanation → related records (`ul divide-y`) → key facts (`dl divide-y`, rows
  `grid grid-cols-[7rem_minmax(0,1fr)] gap-2 py-2 text-sm`).
- **Several long sections of equal weight** (hearings, participants, comments, timeline): one tabs card —
  `Card className="gap-0 py-0"` → `Tabs` → bar `border-b px-3 py-2`, triggers with "(n)" → body `p-4`. The open
  tab is `?tab=`.
- **A document or a source row** opens in a `Sheet` (`sm:max-w-3xl`), not a new page and not expanded in place,
  so the record stays put; the open document is `?doc=`.
- **A table inside a `Panel`** (evidence lines): `<div className="overflow-hidden rounded-md border">` around the
  `Table`, same header and number rules; a totals row is `border-t bg-muted/50 font-medium`.
- A record that does not exist: `EmptyState` with a link back to the list.

## Editable grid

Planning and data-entry tables that replace an Excel sheet: plans by month, consensus adjustments, submissions.

```tsx
<div className="flex flex-col gap-4">
  <SaveBar count={dirty} saving={saving} onSave={save} onDiscard={discard} locked={lockedReason} />
  <PageHeader title=… subtitle=… actions={<AddLineDialog />} />
  <KpiRow>…what the edits add up to, recalculated live…</KpiRow>
  <Panel title=… actions={<Toolbar />}>
    <p className="mb-2 text-xs text-muted-foreground">{shown} / {total} rows · <GridLegend /></p>
    <PlanGrid … />
  </Panel>
</div>
```

- The grid is Handsontable in the app's skin (`patterns.md` → Editable grid). Never ship a grid library's default look.
- Cell states, the same everywhere: editable = card background; calculated = `dz-calc`; edited, not saved =
  `dz-dirty`; invalid = the library's error cell (red tint); totals row = `dz-total`, pinned at the bottom.
  A legend line above the grid names the ones in use.
- **One save path:** the `SaveBar`. The draft lives above the routes, so switching tabs keeps it. ⌘S saves.
  Leaving the site asks (`beforeunload`); changing the scope with a draft asks through `ConfirmDialog`.
- Toolbar (panel actions): `ToggleGroup` for the measure or view, selects, search `h-8 w-64 pl-8`, a `Switch`
  with its label; bulk tools ("%" apply) open a `Dialog`.
- A locked or approved version: `SaveBar locked={…}` states why, and the grid is read-only.
- After saving: `toast.success("12 rows saved")`; if results need a recompute, the context strip says so.

## Settings

Parameters, thresholds, master data.

- **Uploads with several steps** (choose → preview → load) are a `Dialog` (`sm:max-w-xl`): the footer is ghost
  "Cancel" + "Load" before the work starts and a single "Close" once it has run.
- One `Panel` per group, in `grid gap-4 lg:grid-cols-2`. The description says what changing these does and when it takes effect.
- Rows `divide-y rounded-md border`, each `grid grid-cols-[minmax(0,1fr)_8rem_2rem] items-center gap-2 px-3 py-2`:
  label + `InfoTip` (meaning, allowed range), muted "who · when", the input (`h-8 text-right tabular-nums`,
  unit beside it), a history icon button that opens a `Dialog` with the versions.
- Edits collect in the `SaveBar`; changed inputs use the dirty tint, invalid ones the destructive tint. Switches
  that take effect at once (enable a rule) save immediately and toast.
- After a save that changes results, an `Alert` stays until the recompute: "Saved. Results update at the next
  computation." + outline "Recompute now".
- Tabular master data uses the editable grid. Uploads: choose file → preview (row count, detected columns, problems) → "Load" with progress `n / N`.

## Workflow record

Something that moves through states with different people acting on it: a submission, a plan version, a period close.

- **Head card:** `StatusBadge`, type, due date (overdue in `text-destructive` with the day count), "last saved: who · when" in `text-xs text-muted-foreground`; actions on the right.
- **Action order, left to right:** secondary (outline) then the one primary step for the current user and state:
  "Save draft" → **"Submit"**; **"Approve"** → "Request revision" is the one exception where the primary comes
  first, because approve is the expected path. Every transition goes through `ConfirmDialog`; rejecting or
  reopening requires a note.
- **Why it is read-only** is always stated in an `Alert` under the head card ("Approved; reopen it to make changes").
- **Validation** runs on submit and lists problems in one `Alert variant="destructive"` (at most 20, then "+n more"), each naming the field or row.
- **Body:** `grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]` — the form or grid on the left; versions and the timeline on the right.
- **Roles:** a page the user may not use shows an `EmptyState` naming the role needed; a tab they may not use is not in the tab bar.

## Guide

The in-app manual, last tab, route `/guide`. Every app has one; in a small app it can be a single page.

- `grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]`: a sticky table of contents with a search box (`/` focuses it)
  and an article `max-w-4xl`. Sections are `scroll-mt-20 border-b py-6`, `h3 text-base font-semibold`, body `text-[15px] leading-relaxed`.
- One section per screen (its id is the `help` prop of that screen's `PageHeader`), then how the numbers are
  calculated, Orion, and release notes. Screenshots are recaptured from the live app, not stored mock-ups.
- The context strip is hidden here; the page prints without header and tabs.

## Orion page

Only when long conversations are a main task of the app. The header button and the side panel exist in every
app, including this one: `ask()` from a page always opens the panel, so the user keeps the record in view.

- A tab `/orion` holding `Card className="h-[calc(100svh-17rem)] min-h-[32rem] gap-0 overflow-hidden py-0"`,
  messages in a `mx-auto max-w-3xl` column, the same message, chip and composer styles as the panel
  (`patterns.md` → Orion). Chat history is a dropdown in the card header, or a collapsible `w-64` list on the
  left when the app keeps many chats; saved insights are a second view of this tab, as neutral `Card`s.
- An app with a richer chat (history, citations, charts in answers) has **one** message renderer and one chat
  hook; the panel and the page both use them. Replace the kit's `OrionPanel` body with that renderer, keeping
  its frame (sheet width, header, context chip, composer, disclaimer).
- The chat id is `?chat=` (opening a chat is a push, so Back returns to the previous one). A record the chat
  is about is `?context=<kind>:<id>`; the page resolves it to the same text `context` that `ask()` takes.
- Steps Orion took show as a muted pill ("3 queries"). It may expand to what was looked up, in business words;
  query text and table names appear only for users with a technical role.
