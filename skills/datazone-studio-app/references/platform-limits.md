# Platform behaviour that breaks apps silently

Observed while building studio apps on Datazone. Most of these return a wrong or empty result instead of an error. Behaviour may differ by version: when a line matters, check
it with one query on your deployment.

## Queries

| Symptom | Cause | Do |
|---|---|---|
| exactly 500 rows (the default cap; a deployment can set another) | every query, endpoint and `execute_query` in an action is capped, whatever the `LIMIT` | page with a total `ORDER BY`; aggregate in SQL; use `POST /dataset/export` for whole tables |
| `WHERE x IS NOT NULL` finds nothing | materialised tables; `NOT (x IS NULL)` fails too | `isNotNull(x)` |
| `NOT IN (SELECT …)` finds nothing | nullable column inside a CTE | `LEFT ANTI JOIN` |
| an action works, but on no rows | `execute_query` returns nothing when the SQL failed | treat an empty result you did not expect as an error; run the SQL on its own |
| "aggregate function found inside another aggregate" | an alias equal to a column: `sum(amount) AS amount` | a new name: `sum(amount) AS amount_total` |
| fields come back as `r.title` | `x.*` in a join where names repeat | list and alias the columns |
| a comparison with zero is unstable | a sum of floats | round first |
| the table of another project is read | the database is shared by the organisation | use the dataset's full alias; filter any listing by project |

**Many rows for one screen:** the cap counts result rows, so pack them when a grid needs thousands:
`SELECT arrayStringConcat(groupArray(formatRowNoNewline('JSONCompactEachRow', a, b, c)), '\n') AS packed FROM … GROUP BY cityHash64(key) % 20`.
Try aggregation and paging first.

## Endpoints

- Results are cached for an hour. Anything the app writes needs a `synced_at` filter that changes (`lib/api.ts` in the
  design kit). A script that sends a fixed value sees old data as well.
- **Do not sanitise that value by removing `*/`**: `**//` becomes `*/` again after the removal. Allow digits only:
  `{% if synced_at %}/* {{ synced_at | int }} */{% endif %}` and send a number.
- `page`, `page_size` and `sort_by` are built in on query endpoints (from 1.8.3) and never reach the template, so do not use
  them as names of your own filters. Filter names have at least three characters.
- For a moment during a deploy, reads can return 500. Retry reads twice; do not retry writes.

## Endpoints that already exist

An older project may have a text parameter such as `refresh` that strips `*/`. Replace it with the integer `synced_at` above before reading the
endpoint live; the kit sends only that name.

## Knowledge objects

- **Names are unique in the organisation**, not in the project: `Comment` or `RuleConfig` fails to deploy when another
  project has it. Prefix them (`PayRuleConfig`). When looking one up by name, always filter by project.
- **Do not name a field `version`**: every write then fails with a 500. Use `plan_version`.
- Integers can come back as strings (`"1"`): convert with `num()` before comparing.
- `DELETE` is a soft delete. A record created again with the same primary key continues the old version history. Do not
  test on ids that matter.
- The primary key cannot be changed. For an object without data worth keeping: remove it from `config.yml`, deploy, add it back, deploy.

## Objects in SQL

Each object has a table, `object_<branch>_<object name in snake case>_<suffix>`, for example `object_main_pay_finding_024da849`. It exists
after the first deploy. Endpoints and actions read objects through it; there is no read method to rely on in an action. Find it once:

```sql
SELECT name FROM system.tables WHERE name LIKE 'object_main_%' AND comment LIKE '%project_id:<project id>%'
```

The database is shared by the organisation, so never pick a table by its name alone. Tables ending in `__raw` hold every version; do not
use them. The name contains the branch: an endpoint written for `main` reads `main`'s records on every branch,
while the app on another branch writes to its own. Test the write-and-read loop on `main`, or give the branch its own table name in the
endpoint file and restore it before merging.

**Findings with their decisions.** Findings come from a pipeline, decisions from an object. Join them in the endpoint; do not send lists of ids
from the browser. A finding without a decision is new:

```sql
SELECT f.finding_id, f.severity, f.amount, if(ifNull(s.st, '') = '', 'new', s.st) AS status, count() OVER () AS total_rows
FROM finding_1a2b3c f
LEFT JOIN (SELECT finding_id, argMax(status, updated_at) AS st FROM object_main_pay_finding_024da849 GROUP BY finding_id) s
  ON s.finding_id = f.finding_id
WHERE 1 {% if statuses %}AND has(splitByChar(',', '{{ statuses }}'), if(ifNull(s.st, '') = '', 'new', s.st)){% endif %}
ORDER BY f.amount DESC, f.finding_id
LIMIT {{ (limit_rows or 50) | int }} OFFSET {{ (offset_rows or 0) | int }}
{% if synced_at %}/* {{ synced_at | int }} */{% endif %}
```

The summary endpoint uses the same join, which is what makes the KPIs move after a decision.

This needs an `updated_at` field that every write sets. Without one, read the table as it is.

**Writing from an action:** `KnowledgeObject("PayFinding").batch_upsert([row])`. Read the current row first and send every field; do not count on
omitted fields being kept.

## Actions and flows

- Return a list. Before Datazone 1.8.7 parameters arrive as text, whatever the type hint.
- Never define a function called `requests` in an action file: it shadows the module the platform uses.
- Run heavy actions one after the other; two at once can drop the connection.
- Python and REST nodes of a flow may run without user identity and without access to secrets. Test that first if a
  flow is to call the Datazone API.

## Build

- **Out of memory at "transforming…"**: `rollup` 4.64.0 was installed. Pin the version the kit uses:
  `npm pkg set overrides.rollup=4.63.5`. If it is already there, look for a very large file or dependency imported by the app and load it with `import()`.
- **`ETARGET` at "Installing dependencies"**: a transitive package is too new for the build's registry. Pin it in `overrides`.
- The served app needs a signed-in session; an API key gets a 404 even when the app works. To take screenshots from a
  script, run the kit's `vite.config.js` with `DZ_DEV_PROXY=1`, `DATAZONE_HOST` and
  `DATAZONE_API_KEY` (`debugging.md` → Local development).

## Pipelines

- Decorator arguments are parsed, not run: literals only. A variable can silently lose lineage.
- A new output dataset is registered when a run is submitted. Do not chain deploy and run in one command.
- `datazone project deploy` commits the whole working tree on `main`. Prefer `git push`; run `git status` first.
