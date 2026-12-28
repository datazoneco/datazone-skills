/**
 * Records of a knowledge object: list, create, update, history. For a plain edit without rules; when a write needs a check
 * or changes several records, use an action (`act()` in lib/api.ts). After a write, live endpoint reads skip their cache.
 */
import { bumpWrites, guard } from "@/lib/api"
import { apiFetch, branch } from "@/lib/datazone"
import { OBJECTS, objectId } from "@/lib/resources"

export type ObjectKey = keyof typeof OBJECTS
/** `_key` addresses an instance in the API; never show it. */
export type Instance<T> = T & { _key: string; _version?: number }

const b = `branch=${encodeURIComponent(branch)}`
const path = async (name: ObjectKey, suffix = "") => `/knowledge-object/${await objectId(OBJECTS[name])}/instances${suffix}`

/** One page (at most 100). `where` holds equality filters, ANDed; for anything richer, read through an endpoint. */
export function listInstances<T>(name: ObjectKey, where: Record<string, unknown> = {}, page = 1): Promise<{ items: Instance<T>[]; total_count: number }> {
  const filters = Object.entries(where).map(([column, value]) => `&filters=${encodeURIComponent(JSON.stringify({ column, operator: "equal", value }))}`)
  return guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockObjects.list(name, where) as unknown as { items: Instance<T>[]; total_count: number }
    return apiFetch(`${await path(name)}?${b}&page=${page}&page_size=100${filters.join("")}`)
  })
}

/** 409 when the primary key exists, 400 when a value is not allowed. */
export async function createInstance<T>(name: ObjectKey, fields: T): Promise<Instance<T>> {
  const row = await guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockObjects.create(name, fields as object) as unknown as Instance<T>
    return apiFetch<Instance<T>>(`${await path(name)}?${b}`, { method: "POST", body: JSON.stringify(fields) })
  })
  bumpWrites()
  return row
}

/** Send only what changed; the primary key cannot change. */
export async function updateInstance<T>(name: ObjectKey, key: string, changes: Partial<T>): Promise<Instance<T>> {
  const row = await guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockObjects.update(name, key, changes) as unknown as Instance<T>
    return apiFetch<Instance<T>>(`${await path(name, `/${encodeURIComponent(key)}`)}?${b}`, { method: "PATCH", body: JSON.stringify(changes) })
  })
  bumpWrites()
  return row
}

/** Every stored version, newest first. The object needs `store_versions: true`. */
export async function instanceHistory<T>(name: ObjectKey, key: string): Promise<Instance<T>[]> {
  const rows = await guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockObjects.history(name, key) as unknown as Instance<T>[]
    return apiFetch<Instance<T>[]>(`${await path(name, `/${encodeURIComponent(key)}/history`)}?${b}`)
  })
  return [...(rows ?? [])].sort((x, y) => (y._version ?? 0) - (x._version ?? 0))
}
