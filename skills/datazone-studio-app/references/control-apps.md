# Control cockpit apps

For apps that run a **fixed list of controls per period and per entity** (company, plant, store): closing cockpits, tax
or compliance checks, reconciliations. The unit of work is a control with a status. Each failed control usually
leads to findings, which follow `findings-apps.md`.

## Principles

1. **Status, then the sentence, then the proof.** Badge → what was found, in words → amount → the lines.
2. **"Not checked" never looks like "passed".** Not run, no data, waiting for a source and out of scope each have
   their own status and icon, and say what is missing ("Needs: bank statement").
3. **Scope lives in the URL**: `SCOPE_KEYS = ["period", "company"]` in `lib/scope.ts`; the kit's links keep it.
4. **One entity or all of them, on the same pages.** One chosen: its overview. "All": every page switches to its
   side-by-side form. Only one defined: open on it.
5. **Every number can be traced**: amount → evidence lines → source document; result → the rule's steps with row counts.

## Status map (`lib/status.ts`)

| Status | Meaning | Tone | lucide icon |
|---|---|---|---|
| `PASS` | ran, nothing found | success | `CircleCheck` |
| `FAIL` | ran, error-level finding | danger | `CircleX` |
| `WARN` | ran, warning-level finding | warning | `TriangleAlert` |
| `ERROR` | the control itself failed | danger | `Bug` |
| `NO_DATA` | ran, an input is missing | warning, dashed | `CircleDashed` |
| `MANUAL_PENDING` | waits for a person | info | `Hand` |
| `NOT_RUN` | not run for this period | neutral | `Clock` |
| `WAITING` | source not connected yet | neutral, dashed | `Hourglass` |
| `OUT` | out of scope | neutral, dashed | `Ban` |

Findings = `FAIL` + `WARN`. "Passed" KPIs are ratios over what could run: `18 / 21`, leaving out `WAITING` and `OUT`.

## Entity × control matrix

The overview when several entities are in scope, and on each group page. Cells take their fill from the status map.

```tsx
import { Link, useLocation } from "react-router-dom"
import { TONE_FILL } from "@/components/common/status-badge"

const CELL = "block size-5 rounded-[4px] outline-offset-2 hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring"
const { search } = useLocation()
const link = (path: string, company: string) => {
  const p = new URLSearchParams(scopeSearch(search)); p.set("company", company)
  return { pathname: path, search: `?${p}` }
}

<div className="relative overflow-x-auto pb-1">
  <table className="border-separate border-spacing-[2px]">
    <thead>
      <tr>
        <th />
        {controls.map((c) => (
          <th key={c.code} className="h-14 align-bottom">
            <span className="block origin-bottom-left translate-x-2.5 -rotate-60 font-mono text-[10px] font-normal whitespace-nowrap text-muted-foreground">{c.code}</span>
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((r) => (
        <tr key={r.entity.code}>
          <th scope="row" className="sticky left-0 z-10 bg-card pr-3 text-left font-normal">
            <Link to={link("/", r.entity.code)} className="block w-44 rounded-md px-2 py-1 hover:bg-accent">
              <EntityTag code={r.entity.code} name={r.entity.name} className="text-sm" />
            </Link>
          </th>
          {controls.map((c) => {
            const cell = r.cells[c.code]
            const status = cell?.status ?? "NOT_RUN"
            return (
              <td key={c.code}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link to={link(`/controls/${c.code}`, r.entity.code)} className={cn(CELL, TONE_FILL[CONTROL_STATUS[status].tone])}
                      aria-label={`${r.entity.code} ${c.code}: ${t(`status.${status}`)}`} />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-80">{c.title} · {t(`status.${status}`)} · {cell?.sentence}</TooltipContent>
                </Tooltip>
              </td>
            )
          })}
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

- This is the one accepted raw `<table>`. Below it, a legend with swatch, icon and label for each status in use.
- Two statuses with the same tone need a second mark in the cell (a dashed border, a dot), so they can be told apart.
- Counting and sorting live in a pure, tested function; the component only renders.
- On a phone it scrolls sideways under the sticky entity column. Do not stack it.
- Without entities, the matrix is process area × severity, or control group × period.

## Control page

- "← Controls" and previous / next with the neighbours' codes; `J` / `K` do the same (not while typing).
- Head card: status, code, group, severity → title → the result sentence → entity and period chips → amount and evidence count.
- Then evidence → parameters → "How was this calculated?" as a step timeline (title, one sentence, row count, sample rows).
- All entities in scope: one row per entity (code · name, sentence, amount, badge) instead of a result.
- Waiting or out of scope: what is needed takes the place of the evidence.

## Documents and rules

- **Documents** the user uploads: a table per period (status, file, uploaded by, preview), and a preview dialog with the
  document on the left and the extracted lines on the right. Show what was read before saving it.
- **Rule settings:** changing a parameter saves a new version and says when it applies. If the rule can be tested
  before saving, show how many findings it would give against today's number.
