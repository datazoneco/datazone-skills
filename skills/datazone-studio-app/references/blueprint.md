# Blueprint before build

A shallow app is decided before the first line of code: someone listed datasets and charts, so the app shows data.
A deep app starts from a person's job and gives them a way to finish it. This file produces the short
blueprint that makes the difference, then the build order.

**The core test: the loop closes.** The user finds something, understands it, acts on it, and sees the headline
number move because they acted. If no action in the app changes a number on the overview, it is a report.

## Studio app or Intelligent App

- The user named a studio app, or someone can act on what the data shows: studio app. Requested KPIs and charts go in it.
- They only want to look at numbers: an Intelligent App (`datazone-intelligent-app`), which is far less work.

## 1. Write the blueprint

Planning needs three other files: the one for the kind of app (`findings-apps.md`, `control-apps.md` or
`monitoring-apps.md`; two of them if the app is both, such as alarms that become work orders), `design.md` → What each page must contain, and `platform-limits.md`.

Fill in every slot. Keep it outside the Datazone repository (that holds only what is deployed) or in the
conversation. `blueprint-example.md` is a filled-in one.

```markdown
# <App name>
User and moment:   who opens it, when, what is waiting on them
Answer sentence:   the first sentence on the overview, with real numbers in it
Loop:              find … → understand … → act … → prove …
What moves:        which KPI changes after the act, from what to what
Work item:         the record they work on, its id format, its statuses, what closes it
Does not do:       one sentence; it becomes part of the app's subtitle

Data:       source → dataset → grain → rough rows; what is real, what is synthetic
Stories:    3–8 specific cases that must be findable in the app: id, what is wrong, amount, which screen shows it
Evidence:   for the work item: expected vs actual, source rows, the steps of the calculation
Writes:     object | who writes it | fields | what it changes on screen
Logic:      action or flow | input | effect  (re-check, approve, draft, simulate, explain)
Orion:      chat questions it must answer | stored texts (overview brief, item explanation) | drafts
KPIs:       name | formula in words | compared with | which action or data load moves it
Charts:     the question it answers | form | tab
Tabs (≤ 8): tab | the question it answers | page type | its main action
Settings:   thresholds and rules the user can change, and when a change takes effect
Assumptions: what the user did not say and you decided
Cut order:  what goes first if time runs out; what is never cut
```

Rules for filling it in:

- **The work item gets its own page and URL.** A dialog is for entering up to six fields, not for reading evidence.
- **Statuses include one that only the system can set** ("verified" after a re-check), so that done is proved, not claimed.
  For a past error, the re-check recalculates the fact. For a forecast or recommendation, it recalculates with the planned
  action included, and the item reopens if that action does not happen.
- **Every tab is a question.** "Vendors" is a table; "Which vendors keep causing findings?" is a page.
- **Stories are data, not decoration.** For real data, find them by query first. For synthetic data, plant them,
  store them in a `*_truth` dataset and assert them in tests. Synthetic rows mixed into real data are flagged
  on every record that uses them.
- **Stories are visible by default:** none has the lowest severity, which lists hide. Savings and data checks are types of
  their own, not severities.
- **Orion appears in three places:** the side panel, a stored brief on the overview, a stored explanation on the
  work item. A fourth, where someone must be told something, is a draft the user edits and sends.
- **Names in shared or demo material are fictional**, and so are people, accounts and addresses.

If the user has not answered something, take the sensible default, write it down as an assumption and go on. Ask only
when the answer changes the loop, the work item or the data source. Show the user the blueprint and wait for
approval once, unless they said to use your judgement. After that, build to the end without further stops.

## 2. Check it before building

- [ ] The answer sentence contains a number, an amount and a consequence.
- [ ] Each step of the loop names a screen and a component on it.
- [ ] "What moves" is a number on the overview, and a named action moves it.
- [ ] At least one object and one action exist, and both are used by a screen.
- [ ] Every story can be reached from the overview in two clicks.
- [ ] No tab exists only because a dataset does.

## 3. Build in this order

| Step | Done when | Read |
|---|---|---|
| 0. Project, permissions, model account for Orion; create the app | the empty app opens | `datazone-project-setup`, `build.md` |
| 1. Datasets, with the stories in them | each story is returned by a query | `datazone-pipeline` |
| 2. Objects and actions | deployed; names and ids looked up | `datazone-knowledge-object`, `ai.md` |
| 3. Endpoints: one query per question, one per action | each answers with realistic filters, including a `'`; each action called once; the re-check moves the number | `datazone-endpoint` |
| 4. Design kit into the app, then shell and tabs | it builds | `design.md` |
| 5. **Work item: list, then detail page with evidence and decision** | the loop closes for story 1 | same |
| 6. Overview | the answer sentence is true | same |
| 7. Orion: instructions, agent, stored texts | the suggested questions get right answers | `ai.md` |
| 8. Remaining tabs, settings, guide | `depth.sh` reports no unexplained miss | `pages.md`, `guide.md` |
| 9. Verify | below | |

**The backend needs three pushes**, because each uses names that exist only after the one before:

1. Pipelines. Run them, then read each dataset's alias.
2. Objects, and actions that use only datasets. Then look up the action ids and the object table
names (`platform-limits.md` → Objects in SQL).
3. Actions that read objects, and all endpoints, with those names and ids filled in.

The detail page comes before the overview: it is where the depth is, and the overview only summarises it. Read
`platform-limits.md` before steps 1–3.

## 4. Verify, then report

1. Walk every story from the overview to its close, in the running app.
2. Every endpoint and every action has been called once. If writes were tested, the test data is reset.
3. `scripts/audit.sh` and `scripts/depth.sh`, as shown in SKILL.md.
4. Type check, tests, build. If you cannot open the app, at least render every route on fixtures (`npm run dev:mock`, or jsdom in a
   test) and check for console errors and raw dictionary keys. Otherwise look at the pages at 1440 and 390 px, light and dark, in each language.
5. Report: the app's URL, the loop in one sentence, the stories with their ids, the assumptions, what was cut.
   Say which of the checks above were not run.

## Signs that it is turning into a report

- The overview has more than six charts and no sentence.
- The detail view is a dialog that repeats the table row in larger type.
- The only write is a status and a comment, and nothing on the overview reacts to it.
- The footer or the pages list source table names instead of saying what the user can do.
- `orion-instructions.md` still holds the template text.
