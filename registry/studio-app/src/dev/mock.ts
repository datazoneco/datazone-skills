/**
 * Fixtures for `npm run dev:mock` (VITE_MOCK=1): the rows each endpoint would return, by its key in lib/resources.ts.
 * Fictional names only. A normal build leaves this file out.
 */
type Params = Record<string, string>

const FIXTURES: Record<string, (p: Params) => unknown[]> = {
  // summary: () => [{ open: 146, critical: 9, at_risk: 1860000 }],
}

export function mockEndpoint(name: string, params: Params): unknown[] {
  return FIXTURES[name]?.(params) ?? []
}

type Row = Record<string, unknown> & { _key: string; _version: number }
/** Object records, by their key in OBJECTS; kept in memory until reload. The last version is the current one. */
const RECORDS: Record<string, Row[][]> = {}

export const mockObjects = {
  list: (name: string, where: Record<string, unknown>) => {
    const items = (RECORDS[name] ?? []).map((v) => v[v.length - 1]).filter((r) => Object.entries(where).every(([k, x]) => r[k] === x))
    return { items, total_count: items.length }
  },
  create: (name: string, fields: object) => {
    const row = { ...fields, _key: `mock-${(RECORDS[name] ??= []).length + 1}`, _version: 1 } as Row
    RECORDS[name].push([row])
    return row
  },
  update: (name: string, key: string, changes: object) => {
    const versions = (RECORDS[name] ?? []).find((v) => v[0]._key === key)
    if (!versions) throw new Error("not found")
    const row = { ...versions[versions.length - 1], ...changes, _version: versions.length + 1 } as Row
    versions.push(row)
    return row
  },
  history: (name: string, key: string) => (RECORDS[name] ?? []).find((v) => v[0]._key === key) ?? [],
}
