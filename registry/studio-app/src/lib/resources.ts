/**
 * Every Datazone resource the app uses, by name. Ids and endpoint slugs differ per deployment and per branch, so
 * they are looked up by name on this bundle's branch, inside this project, and cached. A failed lookup is retried.
 */
import { apiFetch, branch, projectId } from "@/lib/datazone"

/** key used in the app → the endpoint's `name:` in its YAML. */
export const ENDPOINTS = {
  // summary: "Finding Summary",
  // explain: "Explain Finding",
} as const satisfies Record<string, string>

/** key used in the app → the knowledge object's `name:`. */
export const OBJECTS = {
  // review: "PayFinding",
} as const satisfies Record<string, string>

interface ListResponse<T> {
  items: T[]
  total_count: number
}

const PAGE = 100
let slugs: Promise<Map<string, string>> | null = null

async function loadSlugs(): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  for (let page = 1; ; page++) {
    const q = new URLSearchParams({ branch, page: String(page), page_size: String(PAGE) })
    q.append("filters", `[project.$id][$eq]:${projectId}`)
    const r = await apiFetch<ListResponse<{ name?: string; definition?: { slug?: string } }>>(`/endpoint/list?${q}`)
    for (const i of r.items) if (i.name && i.definition?.slug) out.set(i.name, i.definition.slug)
    if (r.items.length < PAGE) return out
  }
}

/** The slug of an endpoint on this branch; one list serves them all. */
export async function endpointSlug(name: string): Promise<string> {
  if (!slugs) {
    slugs = loadSlugs()
    slugs.catch(() => (slugs = null))
  }
  const slug = (await slugs).get(name)
  if (!slug) {
    slugs = null
    throw new Error(`Endpoint "${name}" not found on branch ${branch}`)
  }
  return slug
}

const objects = new Map<string, Promise<string>>()

/** The id of a knowledge object of this project; instance routes take the id, not the name. */
export function objectId(name: string): Promise<string> {
  const hit = objects.get(name)
  if (hit) return hit
  const q = new URLSearchParams({ branch, page_size: "5" })
  q.append("filters", `[name][$eq]:${name}`)
  q.append("filters", `[project.$id][$eq]:${projectId}`)
  const p = apiFetch<ListResponse<{ id?: string; _id?: string }>>(`/knowledge-object/list?${q}`).then((r) => {
    const id = r.items[0]?.id ?? r.items[0]?._id
    if (!id) throw new Error(`Knowledge object "${name}" not found on branch ${branch}`)
    return id
  })
  p.catch(() => objects.delete(name))
  objects.set(name, p)
  return p
}
