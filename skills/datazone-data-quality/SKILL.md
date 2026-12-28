---
name: datazone-data-quality
description: Use when writing or debugging a Datazone data quality Ruleset — git-backed YAML rules that check a dataset, above all custom SQL rules. Triggers on "data quality rule", "datazone ruleset", `custom_query`, `measure: row_count`, `measure: column_value`, `measure_column`, editing a file registered under `rulesets:` in config.yml, a rule that ends in `error`, `no_data` or `not_evaluated`, or a pushed ruleset that never updates.
---

# Datazone Data Quality Rulesets

A ruleset is a YAML file of rules for **one dataset**. Each rule measures one number,
compares it with a threshold, and ends as `passed`, `warning` or `failed`.

## The workflow

1. Write `rulesets/<name>.yaml` and register it under `rulesets:` in `config.yml`
2. **Validate before you push** — `POST /ruleset/validate`, or **Validate** in the ruleset editor
3. `git add`, `git commit`, `git push` to `main` — only `main` is evaluated
4. Run it — **Run Now**, or `POST /ruleset/trigger/{ruleset_id}`
5. Read the results — `GET /ruleset/get-runs/{ruleset_id}`

**A pushed ruleset with a mistake is skipped without an error you can see.** The old rules
keep running. If a push changes nothing, validate the YAML.

## The file

```yaml
# config.yml
rulesets:
  - path: rulesets/orders.yaml     # must be under rulesets/, .yaml or .yml
```

```yaml
# rulesets/orders.yaml
entity_alias: orders               # or entity_id, exactly one of the two
version: 1
rules:
  - alias: email_present           # letters, digits, _ and -; unique in the file
    name: Email is present
    severity: high                 # required: critical | high | medium | low
    check:
      type: missing_percent
      column: email
    thresholds:
      warning: 0.5
      failure: 1
      unit: percent
```

- `alias` is the rule's id. Renaming it resets the rule's history.
- `warning` and `failure` are the **highest value that still passes**. `failure: 0` tolerates nothing.
- `warning` alone does nothing. Always set `failure` when you want a result.

Use a built-in check when one fits (`missing_percent`, `duplicate_count`, `format_check`,
`range_check`, `freshness`). Use `custom_query` for everything else.

## Custom SQL rules

`measure` says how to read the result of your SQL. Datazone does not guess it from the query.

| You want | `measure` | Your SQL returns |
|---|---|---|
| "No row may look like this" | `row_count` | The **bad rows**, with a plain `SELECT` |
| "This number must stay under X" | `column_value` | One row with the number in a column |
| Full control of the counts | leave out | `rows_scanned`, `failed_rows` and `metric_value` |

**Prefer `row_count`.** It is the only one that saves the bad rows, so people can see what is wrong.

### `measure: row_count`

```yaml
  - alias: negative_amount
    name: No order has a negative amount
    severity: critical
    check:
      type: custom_query
      measure: row_count
      sql: SELECT * FROM orders WHERE amount < 0
```

Datazone counts the returned rows. Do not write `count()` yourself: that returns one row, so
the metric is always 1.

| `thresholds` | Result |
|---|---|
| None, or no `failure` | Fails on the first returned row |
| `failure: 10` | Up to 10 returned rows pass (`unit` defaults to `count`) |
| `failure: 5` with `unit: percent` | Returned rows up to 5% of the dataset's rows pass |

The percentage uses the row count of the ruleset's own dataset, even when the SQL reads other
tables. On an empty dataset a percent rule ends as `no_data`.

### `measure: column_value`

```yaml
  - alias: orphan_share
    name: Orders without a customer
    severity: high
    check:
      type: custom_query
      measure: column_value
      measure_column: orphan_pct
      sql: |
        SELECT
          count() AS rows_scanned,
          countIf(customer_id IS NULL) AS failed_rows,
          100.0 * countIf(customer_id IS NULL) / count() AS orphan_pct
        FROM orders
    thresholds:
      warning: 1
      failure: 2
      unit: percent
```

- Only the **first row** is read.
- Without `measure_column`, the metric is read from `metric_value`.
- The value is compared **as it is**. `unit` does not convert it: return 2.5 for 2.5%, not 0.025.
- No default threshold. Without `failure` the rule ends as `not_evaluated`.
- Return `rows_scanned` and `failed_rows` too if scoring formulas use them. They count as 0 when missing.

## Value ranges

Use `range_check` with the minimum and the maximum in `thresholds`:

```yaml
  - alias: amount_in_range
    name: Amount is between 0 and 100000
    severity: medium
    check:
      type: range_check
      column: amount
    thresholds:
      comparator: between
      value: 0                   # minimum
      secondary_value: 100000    # maximum
      unit: count
```

- **One row outside the range fails the rule.** The minimum and the maximum themselves pass.
- Rows where the column is null pass. Add a `missing_percent` rule if it must be filled.
- Do not set `warning` or `failure`. Validation rejects them on a `range_check`.
- `unit` only changes the metric: `count` (default) or `percent` of rows outside the range.
- Numeric columns only. For dates, use `custom_query` with `measure: row_count`.
- The Value Range library template checks 0 to 100000. Set the same `thresholds` block to change it.
- `comparator`, `value` and `secondary_value` are ignored on every other check.

To allow some rows outside the range, use `custom_query` with `measure: row_count` and a `failure`:
`SELECT * FROM orders WHERE amount < 0 OR amount > 100000`.

## What validation rejects

| Message | Fix |
|---|---|
| `Rule "x" uses measure, which only custom_query checks support.` | Remove `measure` / `measure_column`, or use `type: custom_query` |
| `Rule "x" sets measure_column, which measure: row_count does not use.` | Remove `measure_column`, or use `measure: column_value` |
| `rules.0.check.measure: Input should be 'row_count' or 'column_value'` | Fix the value |
| `Rule "x" needs a range in thresholds: comparator: between, value (min) and secondary_value (max), both numbers.` | Add all three to the `range_check` |
| `Rule "x" has a value (min) greater than its secondary_value (max).` | Swap them |
| `Rule "x" sets warning or failure, which range_check does not use; set comparator: between, value (min) and secondary_value (max).` | Remove them, set the range |
| `Rule "x" uses unit: hours; range_check supports count or percent.` | Use `count` or `percent` |
| `Rule "x" needs a severity.` | Add `severity` |

**Validation does not run the SQL.** A missing `sql`, a syntax error or a wrong column name
passes validation and ends as `error` on the run. Run the query in SQL Explorer first.

## What the user sees when a rule fails

A sample of up to 100 rows is saved for each `failed` or `warning` result. Open the rule, or call
`GET /ruleset/get-failed-rows/{run_id}/{alias}`. It needs `ruleset:read` and `dataset:read`.

| `measure` | Shown as | `kind` |
|---|---|---|
| `row_count` | **Failed rows**: the rows the SQL returned | `failing_rows` |
| `column_value` or left out | **Query result at failure**: the SQL's own result | `query_result` |

For `row_count`, select the columns that explain the problem (or `*`), not only the key.

## Debugging

| Symptom | Likely cause |
|---|---|
| Push changed nothing | The YAML did not validate, the file is not under `rulesets/`, or `entity_alias` is unknown |
| `error` | The SQL failed, `sql` is missing, the query does not return `measure_column`, or a `range_check` is on a date or text column |
| `not_evaluated` | No `failure` threshold |
| `no_data` | The metric is null, for example a percent rule on an empty dataset, or no `metric_value` column. A `range_check` on an empty dataset |
| `row_count` rule always has metric 1 | The SQL returns `count()` instead of the bad rows |

`GET /ruleset/get-preview-sql/{ruleset_id}/{alias}` returns the exact SQL a rule runs.

## Related

- `datazone-project-setup` — cloning, profiles, the deploy loop
- `datazone-api` — auth and filter syntax for the calls above

A complete file with both measures: `examples/orders-ruleset.yaml`.

Official docs: https://docs.datazone.co/reference/development/data-quality
