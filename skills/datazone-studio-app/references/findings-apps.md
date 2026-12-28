# Findings and recommendations apps

For apps whose work list is **ranked by consequence**: audit findings, budget anomalies, stock actions, fraud alerts,
maintenance risks. Page structure and components are in `pages.md`; this is what this kind of app adds.

## The sentence is the product

Each finding or recommendation has one sentence that a colleague could act on without opening anything else. Write
it in the data layer, per language, next to the numbers it quotes, so list, detail, Orion and export all agree.
If an existing pipeline writes one language only and you may not change it, build the sentence in one function from the rule's dictionary
entry and the numbers, and use that function everywhere.

| Weak | Good |
|---|---|
| "Overtime anomaly, plant 2000" | "63 night-shift employees were paid planned overtime instead of recorded hours: 391,991 too much" |
| "Aged stock found" | "Fill order 4711 from the 110-day-old stock in warehouse B instead of producing it; margin 8.5%" |

Pattern: **who or what · what is wrong or what to do · how much · compared with what.**

## Ranking

- One order for the whole app: severity, then amount. State it in the list's subtitle.
- Severity comes from a rule the guide explains (thresholds, not feeling). Four levels, tokens `sev-*`.
- **Hide the lowest level by default** behind a switch with its count ("Show low (8,325)"), so a long tail does
  not bury the work.
- Savings and opportunities are not errors: give them their own impact type in `success`, never a severity colour.
- The same document caught by several rules is counted once in the amounts; where that is impossible, say so in the KPI's `help`.

## List

- Theme or category tabs above the filters, each with count and amount, computed over the *other* active filters.
- Preset views as chips for the questions people ask weekly ("Mine", "Due this week", "Over 1M").
- Two-line rows: entity and the sentence; amount right-aligned; severity as a badge with an icon.

## Detail: proving the sentence

1. **What changed** — the one chart that proves the headline, with a caption sentence.
2. **Expected and actual** — a table with expected, actual, difference and amount per line. This is the evidence
   people trust; a paragraph is not.
3. **How was this calculated?** — inputs, numbered steps with intermediate values, thresholds applied, source rows.
4. **Decision** in the right rail: status, assignee, note; then history. Where a fix can be verified, a "Re-check"
   button that runs an action, sets *verified* and moves the KPIs.
5. **Tell someone** — a message drafted by Orion for a named recipient, edited by the user before it is marked sent.
6. **Related** — other findings of the same entity, the same rule.

A recommendation also shows what happens if it is ignored, and the alternatives with their cost.

## Overview

The answer sentence, four KPIs (open, amount at risk, share clean, days left), Orion's brief, the top findings, where
the risk sits (entity × category, each cell opening the filtered list), and whether it is getting better over time.

## Blocking and approval

If the process has a gate (pay, post, submit), the app has the button. It is disabled while blocking findings are open
and its tooltip says how many. A gate that reacts to the work is what makes the list matter.
