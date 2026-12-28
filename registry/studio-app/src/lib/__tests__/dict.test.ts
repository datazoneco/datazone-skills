import { describe, expect, it } from "vitest"

import { dict } from "../dict"
import { translate } from "../i18n"
import * as statusMaps from "../status"

const placeholders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(",")

describe("dict", () => {
  it("has Turkish and English for every key, with the same placeholders", () => {
    for (const [key, entry] of Object.entries(dict)) {
      expect(entry.tr.trim(), `${key}.tr`).not.toBe("")
      expect(entry.en.trim(), `${key}.en`).not.toBe("")
      // "one||many" plural pairs: every form carries the same placeholders
      const forms = [...entry.tr.split("||"), ...entry.en.split("||")]
      for (const f of forms) expect(placeholders(f), key).toBe(placeholders(forms[0]))
    }
  })

  it("has a label for every status in lib/status.ts", () => {
    for (const map of Object.values(statusMaps)) for (const code of Object.keys(map)) expect(dict[`status.${code}`], code).toBeTruthy()
  })

  it("calls the assistant Orion and names no vendor, model or engine", () => {
    for (const [key, entry] of Object.entries(dict)) {
      for (const text of [entry.tr, entry.en]) {
        expect(text, key).not.toMatch(/asistan|assistant|\bbot\b/i)
        expect(text, key).not.toMatch(/Claude|Anthropic|GPT|OpenAI|Gemini|ClickHouse|\bSQL\b|\bLLM\b/)
      }
    }
  })

  it("fills placeholders and picks the plural form", () => {
    expect(translate("list.count", "en", { n: 1 })).toBe("1 record")
    expect(translate("list.count", "en", { n: 5 })).toBe("5 records")
    expect(translate("list.count", "tr", { n: 5 })).toBe("5 kayıt")
    expect(translate("no.such.key", "tr")).toBe("no.such.key")
  })
})
