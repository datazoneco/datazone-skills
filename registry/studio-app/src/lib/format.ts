import { CURRENCY } from "./app"
import { getLang, type Lang } from "./lang"

/**
 * Every number and date the app shows goes through this file; components never call toFixed / toLocaleString.
 * Each function takes an optional `lang` (default: the current UI language) so it works outside React and in tests.
 * TR uses tr-TR (1.234,5 · %12,5 · 10,4 Mn TL), EN uses en-US (1,234.5 · 12.5% · TRY 10.4M).
 * Missing / non-finite values render as "—", never 0 or NaN.
 * Datetimes without a zone are UTC as stored and are not shifted by the browser zone.
 * An app adds its own formatters (weekday, time of day, relative time) to this file, with the same `lang` argument.
 */
export const EMPTY = "—"

const locale = (lang: Lang) => (lang === "tr" ? "tr-TR" : "en-US")
const L = (lang?: Lang): Lang => lang ?? getLang()
type Num = number | string | null | undefined

/** null / "" / NaN → null, else the number. */
export function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const MONTHS: Record<Lang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
}
const SYMBOL: Record<string, string> = { TRY: "TL", EUR: "€", USD: "$" }

/** A real minus sign (−), so negative numbers line up and read as numbers. */
const minus = (s: string) => s.replace(/^-/, "−")

/** A number as typed in an input field: decimal comma in Turkish, no grouping. */
export function inputNumber(v: number): string {
  return getLang() === "tr" ? String(v).replace(".", ",") : String(v)
}

/** Plain number: `1.234` / `1,234`. `digits` = maximum decimals. */
export function number(v: Num, digits = 0, lang?: Lang): string {
  const n = toNumber(v)
  if (n === null) return EMPTY
  return minus(new Intl.NumberFormat(locale(L(lang)), { maximumFractionDigits: digits }).format(n))
}

/** Fixed decimals: `1.234,50`. For prices and rates. */
export function decimal(v: Num, digits = 2, lang?: Lang): string {
  const n = toNumber(v)
  if (n === null) return EMPTY
  return minus(new Intl.NumberFormat(locale(L(lang)), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n))
}

/**
 * Compact number for KPI tiles and chart axes: `10,36 Mr`, `742,5 Mn`, `512 Bin` / `10.36B`, `742.5M`, `512K`.
 * Turkish thousands are "Bin", not Intl's "B", which a finance reader takes for billions.
 */
export function compact(v: Num, lang?: Lang): string {
  const n = toNumber(v)
  if (n === null) return EMPTY
  const l = L(lang)
  if (l === "tr") {
    const abs = Math.abs(n)
    const [div, unit, d] = abs >= 1e9 ? [1e9, " Mr", 2] : abs >= 1e6 ? [1e6, " Mn", 1] : abs >= 1e3 ? [1e3, " Bin", 0] : [1, "", 0]
    return `${number(n / (div as number), d as number, l)}${unit}`
  }
  return minus(new Intl.NumberFormat(locale(l), { notation: "compact", maximumFractionDigits: Math.abs(n) >= 1e9 ? 2 : 1 }).format(n))
}

/**
 * Money with its unit, always: `29.143.958 TL`, `12.345,67 €` / `TRY 29,143,958`, `€12,345.67`.
 * `compact` → `742,5 Mn TL` / `TRY 742.5M`. An unknown currency code is appended as it is.
 */
export function money(v: Num, currency = CURRENCY, opts: { compact?: boolean; digits?: number; lang?: Lang } = {}): string {
  const n = toNumber(v)
  if (n === null) return EMPTY
  const lang = L(opts.lang)
  const sym = SYMBOL[currency] ?? currency
  if (lang === "tr") {
    const body = opts.compact ? compact(n, lang) : opts.digits === undefined ? number(n, 0, lang) : decimal(n, opts.digits, lang)
    return `${body} ${sym}`.trim()
  }
  try {
    return minus(
      new Intl.NumberFormat(locale(lang), {
        style: "currency",
        currency,
        notation: opts.compact ? "compact" : "standard",
        maximumFractionDigits: opts.digits ?? (opts.compact ? 1 : 0),
        minimumFractionDigits: opts.compact ? 0 : (opts.digits ?? 0),
      }).format(n),
    )
  } catch {
    return `${number(n, opts.digits ?? 0, lang)} ${currency}`.trim()
  }
}

/** A difference in money, signed: `+12.500 TL`, `−3,2 Mn TL`. */
export function signedMoney(v: Num, currency = CURRENCY, opts: { compact?: boolean; digits?: number; lang?: Lang } = {}): string {
  const n = toNumber(v)
  if (n === null) return EMPTY
  return `${n > 0 ? "+" : ""}${money(n, currency, opts)}`
}

/** Ratio as percent with fixed decimals: 0.125 → `%12,5` / `12.5%`; 0.08 → `%8,0`. The % goes in front in Turkish. */
export function pct(ratio: Num, digits = 1, lang?: Lang): string {
  const n = toNumber(ratio)
  if (n === null) return EMPTY
  const l = L(lang)
  const s = decimal(Math.abs(n) * 100, digits, l)
  return `${n < 0 ? "−" : ""}${l === "tr" ? `%${s}` : `${s}%`}`
}

/** Signed change: 0.12 → `+%12,0`, −0.08 → `−%8,0`. */
export function signedPct(ratio: Num, digits = 1, lang?: Lang): string {
  const n = toNumber(ratio)
  if (n === null) return EMPTY
  return `${n > 0 ? "+" : ""}${pct(n, digits, lang)}`
}

/** Difference of two percentages, in points: 0.031 → `+3,1 puan` / `+3.1 pts`. */
export function points(delta: Num, digits = 1, lang?: Lang): string {
  const n = toNumber(delta)
  if (n === null) return EMPTY
  const l = L(lang)
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${decimal(Math.abs(n) * 100, digits, l)} ${l === "tr" ? "puan" : "pts"}`
}

interface Parts {
  y: number
  m: number // 1..12
  d: number
  hh?: number
  mm?: number
}

/** `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM[:SS][Z]`, `YYYY-MM-DD HH:MM:SS`, `YYYYMMDD` (SAP DATS) → parts, else null. */
export function dateParts(v: string | null | undefined): Parts | null {
  if (!v) return null
  const s = String(v).trim()
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s)
  if (!m) m = /^(\d{4})(\d{2})(\d{2})$/.exec(s)
  if (!m) return null
  const p: Parts = { y: +m[1], m: +m[2], d: +m[3] }
  if (p.m < 1 || p.m > 12 || p.d < 1 || p.d > 31 || p.y < 1900) return null
  if (m[4] !== undefined) {
    p.hh = +m[4]
    p.mm = +m[5]
  }
  return p
}

const pad = (n: number) => String(n).padStart(2, "0")

/** `03.10.2026` / `Oct 3, 2026`. `short` → `3 Eki` / `Oct 3`. */
export function date(v: string | null | undefined, opts: { short?: boolean; lang?: Lang } = {}): string {
  const p = dateParts(v)
  if (!p) return EMPTY
  const l = L(opts.lang)
  if (opts.short) return l === "tr" ? `${p.d} ${MONTHS.tr[p.m - 1]}` : `${MONTHS.en[p.m - 1]} ${p.d}`
  return l === "tr" ? `${pad(p.d)}.${pad(p.m)}.${p.y}` : `${MONTHS.en[p.m - 1]} ${p.d}, ${p.y}`
}

/** Date plus `HH:MM` when the value has a time: `03.10.2026 07:00`. Use it in tooltips; show `timeOrDate` inline. */
export function dateTime(v: string | null | undefined, lang?: Lang): string {
  const p = dateParts(v)
  if (!p) return EMPTY
  const d = date(v, { lang })
  return p.hh === undefined ? d : `${d} ${pad(p.hh)}:${pad(p.mm ?? 0)}`
}

/** `09:48` when the value is today (UTC), otherwise `8 Eki 04:42`. For "computed at", "last saved". */
export function timeOrDate(v: string | null | undefined, lang?: Lang, now: Date = new Date()): string {
  const p = dateParts(v)
  if (!p) return EMPTY
  const time = p.hh === undefined ? "" : `${pad(p.hh)}:${pad(p.mm ?? 0)}`
  const today = p.y === now.getUTCFullYear() && p.m === now.getUTCMonth() + 1 && p.d === now.getUTCDate()
  return today && time ? time : `${date(v, { short: true, lang })}${time ? ` ${time}` : ""}`
}

/** `2026-09` (or any date in it) → `Eyl 2026` / `Sep 2026`; `short` → `Eyl 26`. */
export function monthLabel(v: string, opts: { short?: boolean; lang?: Lang } = {}): string {
  const p = dateParts(/^\d{4}-\d{2}$/.test(v) ? `${v}-01` : v)
  if (!p) return EMPTY
  return `${MONTHS[L(opts.lang)][p.m - 1]} ${opts.short ? String(p.y).slice(2) : p.y}`
}

/** `ms` → `850 ms` / `3,2 sn` / `1 dk 5 sn`. */
export function duration(ms: number, lang?: Lang): string {
  const l = L(lang)
  const n = Math.max(0, Number(ms) || 0)
  if (n < 1000) return `${Math.round(n)} ms`
  if (n < 60_000) return `${number(n / 1000, 1, l)} ${l === "tr" ? "sn" : "s"}`
  const m = Math.floor(n / 60_000)
  const s = Math.round((n % 60_000) / 1000)
  return l === "tr" ? `${m} dk ${s} sn` : `${m} min ${s} s`
}
