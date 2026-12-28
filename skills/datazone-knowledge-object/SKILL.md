---
name: datazone-knowledge-object
description: Use when defining or changing a Datazone Knowledge Object — versioned business entities declared in YAML with fields, primary keys, relationships, and action handlers, standalone or backed by a dataset or view. Triggers on "knowledge object", "datazone object", "backed object", editing a file registered under `objects:` or `metrics:` in config.yml, object relationships, metrics (`AGG()`, metrics files), semantic queries (`/semantic-query/execute`), or an object stuck in PENDING_MIGRATION or ERROR.
---

# Defining Datazone Knowledge Objects

A Knowledge Object is a business entity — Employee, Customer, Contract — declared in
YAML and stored as a versioned table. Objects have typed fields, a primary key,
relationships to other objects, and optional Python action handlers.

## The workflow

1. Write the object YAML (convention: `objects/<name>.yml`)
2. Register it in `config.yml` under `objects:`
3. `git add`, `git commit`, `git push`
4. Wait for migration — the object is not usable until its status reaches `READY`

```yaml
# config.yml
objects:
  - path: objects/employee.yml
```

## A minimal object

```yaml
name: Employee
description: A person employed by the company

fields:
  - name: id
    type: int
    primary_key: true
  - name: name
    type: str
  - name: email
    type: str
    optional: true

settings:
  label_column: name
```

`name` and `fields` are required, and **at least one field must be a primary key**.

Several objects can share one file, separated by `---`.

## Fields

| Key | Default | Notes |
|---|---|---|
| `name` | – | Required |
| `type` | – | Required. `int`, `str`, `float`, `bool`, `datetime`, `date` |
| `primary_key` | `false` | At least one field must set it |
| `optional` | `false` | Whether the field is nullable |
| `mutable` | `true` | `false` freezes the value after creation |
| `default` | – | Database-level default |
| `db_column` / `db_type` | – | Override storage name and type |
| `relationship` | – | See below |
| `options` | – | Allowed values for a `str` field; renders as a dropdown |
| `source_column` | – | Backed objects only. See [Backed objects](#backed-objects) |
| `dimension` | – | `{is_time: true}` makes it a time dimension. `date`/`datetime` already are |

The type list is closed. Anything else — `decimal`, `json`, `uuid` — fails validation
with the supported list in the error.

The definition uses `extra="forbid"` at every level, so a misspelled key fails the
deploy rather than being ignored.

## Relationships

A relationship field holds the **related instance's primary key value** (not its `_key`):

```yaml
fields:
  - name: department_id
    type: int                 # str, int or date
    optional: true
    relationship:
      - object: Department    # Department's only key field is `id`, so this holds an id
```

- Type must be `str`, `int`, or `date`. `int`/`date` must match the related key's type;
  `str` can hold any key.
- **Composite key** on the related object: one field per key field, each naming it with
  `field`. Together they are one link:

  ```yaml
  - name: order_id
    type: str
    optional: true
    relationship: [{object: OrderLine, field: order_id}]
  - name: line_no
    type: int
    optional: true
    relationship: [{object: OrderLine, field: line_no}]
  ```

- **Writes are checked.** A value with no matching instance returns 400
  (`missing_relationships`); a composite link set only partly returns 400
  (`incomplete_relationship`).
- A missing target object, or a field that matches none of its key fields, is recorded as
  `BROKEN` rather than failing the deploy — so a typo in the target name is silent. Check
  the object's relationships after deploying.
- Relationships stored `_key` before 1.8.2; existing values were converted to primary
  key values.

## Settings

```yaml
settings:
  object_type: STANDALONE      # STANDALONE (default) or BACKED
  source: {type: dataset, id: <dataset id>}   # BACKED only; dataset or view
  store_versions: true         # default true: keep previous instance versions
  icon: Users                  # Lucide icon
  label_column: name           # field shown as the instance label
```

- **STANDALONE** — instances are written through the object API.
- **BACKED** — instances are the rows of `source`. Setting `source` makes it BACKED.

## Backed objects

A backed object puts an object on top of an existing dataset or view of the **same
project**. Source fields read columns; custom fields (no `source_column`) are stored by
Datazone and are the only editable ones.

```yaml
name: Invoice
fields:
  - name: InvoiceID
    source_column: InvoiceID
    db_type: Nullable(String)     # must equal the column's ClickHouse type exactly
    primary_key: true
  - name: CustomerID
    source_column: CustomerID
    db_type: Nullable(Int64)
    relationship: [{object: Customer}]
  - name: review_status           # custom field: optional or with a default
    type: str
    default: open
settings:
  source: {type: dataset, id: 6ae9e2eac98b6f2992c4f0ec}
  label_column: InvoiceID
```

- **Source fields:** `db_type` required; `type`/`optional` are derived from it
  (`Nullable(Int64)` → optional `int`; `Array`, `Map`, `JSON`… → `other`, read-only and
  not a key). No `default` or `db_column`. Always read-only.
- **Primary key** must be source fields, with no `NULL`s and unique across the source.
- **Custom fields** must be `optional` or have a `default`.
- **Get exact types first:**
  `GET /knowledge-object/source-columns?project=<id>&source_type=dataset&source_id=<id>`
  → use each `clickhouse_type` as `db_type`.
- **No create, batch or delete** on instances (400). `PATCH` only custom fields.
- **History** lists custom-field edits only; a never-edited instance has none.
- Dataset sources refresh on every new dataset transaction; view sources are live.
- The source is re-validated on every deploy. If it no longer matches (missing column,
  type change, duplicate or NULL keys), the object goes to `ERROR`. Fix the source, then
  `POST /knowledge-object/retry-migration/<id>?branch=main`.

## Actions

Bind a Python function to the object:

```yaml
actions:
  - name: send_welcome_email
    description: Email a new hire their onboarding pack
    handler: objects/employee_actions.py:send_welcome_email
```

`handler` must match `path/to/file.py:function_name` exactly — a path, a colon, and a
valid Python identifier. Anything else fails validation. The file must be committed to
the repository.

## Metrics

Named aggregate formulas, queried by name instead of SQL. Two kinds:

| | Object metric | Metrics file metric |
|---|---|---|
| Where | `metrics:` in the object YAML | A file registered under `metrics:` in `config.yml` |
| Fields | Unqualified: `total_amount` | Qualified: `Order.status` |
| Reuse | – | `AGG(Object.metric)` |
| Query name | `Invoice.invoiced_amount` | `collection_rate` (unique in the organisation) |

```yaml
# objects/invoice.yml
metrics:
  - name: invoiced_amount
    label: Invoiced
    expression: {sql: SUM(total_amount)}
    format: "$0,0"
  - name: outstanding_amount
    expression: {sql: "sumIf(total_amount, status = 'Unpaid')"}
```

```yaml
# metrics/sales.yml (config.yml: metrics: [{path: metrics/sales.yml}])
metrics:
  - name: collection_rate
    label: Collection Rate
    expression:
      sql: 1 - AGG(Invoice.outstanding_amount) / NULLIF(AGG(Invoice.invoiced_amount), 0)
    format: "0.0%"
    ai_context: {synonyms: [paid ratio, payment rate]}
```

Keys: `name`, `expression.sql` (required), `label`, `description`, `format`, `ai_context`.

Rules:

- The SQL must aggregate. No subqueries. Helpers allowed: `to*`, `multiIf`, `ifNull`,
  `isNull`, `dateTrunc`, `formatDateTime`… — `dictGet`, `file`, `url`, `s3`, `remote` are
  rejected.
- Each aggregate is computed on its own object, joined many-to-one to the query's
  dimensions, then combined — no double counting. The path between two objects must be
  unique.
- Object metrics are run once on the view after migration. A failing one lands in
  `definition.metric_errors` and cannot be queried.
- Changing metrics does not trigger a migration.

**Not supported yet:**

| Need | Do instead |
|---|---|
| Mixed aggregation levels (share of total). `OVER` compiles to invalid SQL | Compute the share in the client, or query the total separately |
| A metrics file metric using another metrics file metric | Make the parts object metrics and combine with `AGG()` |

Wrap a part that may have no rows in `ifNull(AGG(...), 0)`, or the result is `NULL`.

## Semantic query

```bash
curl -X POST -H "x-api-key: $DATAZONE_API_KEY" -H "Content-Type: application/json" \
  "https://<your-host>/api/v1/semantic-query/execute" -d '{
    "metrics": ["average_order_value"],
    "dimensions": ["Customer.region", "Order.created_at:month"],
    "filters": [{"field": "Order.status", "op": "eq", "value": "Completed"}],
    "order_by": [{"name": "average_order_value", "desc": true}],
    "limit": 1000
  }'
# → {"sql": "...", "columns": [...], "data": [{...}], "row_count": 9}
```

| Key | Value |
|---|---|
| `metrics` | `Object.metric` or a metrics file metric name (required) |
| `dimensions` | `Object.field`, or `Object.field:day\|week\|month\|quarter\|year` for time fields |
| `filters[].op` | `eq ne gt gte lt lte` (one value), `in not_in` (list), `is_null is_not_null` (no value) |
| `order_by` | Only requested metrics or dimensions. Defaults to the dimensions |
| `limit` | Default 1000, max 10000 |

- Reads **`main` only**, `READY` objects the caller can read, **across the organisation**
  by object name.
- `POST /semantic-query/compile` returns the SQL without running it — use it to check a
  query.
- A query that cannot be answered returns 400 with the reason in `detail.error`, e.g.
  `cannot reach 'Product' from 'Order': no many-to-one relationship path`.

## The migration lifecycle

Changing an object is not instant. After a push the object moves through:

```
PENDING_MIGRATION → MIGRATING → READY
                              ↘ ERROR
```

**Instances are not writable until `READY`.** A deploy that appears to succeed can still
end in `ERROR` at the migration step, so check the object's status rather than only the
deploy status.

## What you cannot change

The deploy fails if you change, for an existing object:

- the **primary key** — adding, removing, renaming, reordering, or retyping a key field
  (instance keys are a hash over the key columns, in order);
- `object_type` (STANDALONE ↔ BACKED);
- `source` of a backed object.

Create a new object instead, and plan a data migration.

## Gotchas

- **Object names are unique in the organisation.** A deploy fails when another project already has a `Comment` or a
  `RuleConfig`. Prefix names per project (`PayRuleConfig`), and filter lookups by project.
- **Do not name a field `version`.** Every instance write then fails with a 500. Use `plan_version`.
- **Integers can come back as strings** from the instance API. Convert before comparing.
- **Deleting an instance is a soft delete.** A new instance with the same primary key continues the old version history.
- **At least one primary key field is mandatory**; an object with none fails validation.
- **Unknown keys fail the deploy** — `extra="forbid"` everywhere.
- **A broken relationship does not fail the deploy.** Verify the target name yourself.
- **Relationship fields hold the related primary key value**, not `_key`.
- **Reordering primary key fields fails the deploy**, even though the diff looks
  cosmetic.
- **Backed `db_type` must match exactly** — `Int64` is not `Nullable(Int64)`.
- **Removing the entry from `config.yml` deletes the object** and schedules cleanup of
  its data.
- `options` only applies to `str` fields.
- **Semantic queries ignore branches.** A metric on a feature branch is not queryable
  until it is merged to `main`.

## Verifying

Check the object's status on the project page, or:

```bash
curl -H "x-api-key: $DATAZONE_API_KEY" \
  "https://<your-host>/api/v1/knowledge-object/list?filters=\[project.\$id\]\[\$eq\]:<project_id>"
```

## Related

- `datazone-api` — reading and writing instances over the API
- `datazone-project-setup` — the deploy loop

Official docs: https://docs.datazone.co/reference/knowledge-objects/overview
Metrics: https://docs.datazone.co/reference/knowledge-objects/metrics
Semantic query: https://docs.datazone.co/reference/knowledge-objects/semantic-query
