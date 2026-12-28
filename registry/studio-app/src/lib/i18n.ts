import { useCallback } from "react"

import { dict } from "./dict"
import { getLang, setLang, useLangValue, type Lang } from "./lang"

export type { Lang }
export type Vars = Record<string, string | number>

/**
 * `t("list.count", { n: 5 })`. Every string of the app is a key in lib/dict.ts with a `tr` and an `en` text.
 * `{name}` placeholders are replaced. "{n} finding||{n} findings" picks the first form when n is 1
 * (English plurals; Turkish nouns do not inflect after a number). A missing key renders as the key itself.
 */
export function translate(key: string, lang: Lang, vars?: Vars): string {
  const entry = dict[key]
  if (!entry) return key
  let text = entry[lang] || entry.tr || entry.en
  if (text.includes("||")) {
    const [one, many] = text.split("||")
    text = vars && String(vars.n) === "1" ? one : many
  }
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m))
}

/** Non-React translate in the current language (messages built in lib code). */
export function t(key: string, vars?: Vars): string {
  return translate(key, getLang(), vars)
}

export type TFunction = (key: string, vars?: Vars) => string

export function useT(): TFunction {
  const lang = useLangValue()
  return useCallback((key: string, vars?: Vars) => translate(key, lang, vars), [lang])
}

export function useLang(): { lang: Lang; setLang(l: Lang): void } {
  return { lang: useLangValue(), setLang }
}

/** The language variant of a bilingual data field: `localized(row, "title", lang)` reads `title_tr` / `title_en`. */
export function localized(row: object | null | undefined, field: string, lang: Lang): string {
  if (!row) return ""
  const r = row as Record<string, unknown>
  const own = r[`${field}_${lang}`]
  const other = r[`${field}_${lang === "en" ? "tr" : "en"}`]
  return typeof own === "string" && own ? own : typeof other === "string" ? other : ""
}
