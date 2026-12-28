import { useEffect, useState } from "react"

import { IS_MOCK } from "./app"
import { getMe } from "./datazone"

export interface Me {
  email: string
  name?: string
}

let mePromise: Promise<Me> | null = null

/** The signed-in user (GET /user/me), fetched once per page view. Mock mode returns a demo user. */
export function loadMe(): Promise<Me> {
  if (!mePromise) {
    mePromise =
      IS_MOCK
        ? Promise.resolve({ email: "demo.user@example.com", name: "Demo User" })
        : getMe().then((u) => {
            const full = typeof u.full_name === "string" ? u.full_name : ""
            const name = full || [u.name, u.surname].filter(Boolean).join(" ") || undefined
            return { email: u.email, name }
          })
    mePromise.catch(() => {
      mePromise = null
    })
  }
  return mePromise
}

/** The signed-in user; undefined while loading or when /user/me fails. */
export function useMe(): Me | undefined {
  const [me, setMe] = useState<Me | undefined>()
  useEffect(() => {
    let alive = true
    loadMe()
      .then((m) => alive && setMe(m))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return me
}
