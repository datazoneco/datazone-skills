import { describe, expect, it } from "vitest"

import { compact, date, dateTime, money, number, pct, points, signedMoney, signedPct, timeOrDate } from "../format"

describe("format", () => {
  it("formats numbers per language", () => {
    expect(number(1234.5, 1, "tr")).toBe("1.234,5")
    expect(number(1234.5, 1, "en")).toBe("1,234.5")
    expect(number(-5, 0, "tr")).toBe("−5")
    expect(compact(742_493_600, "tr")).toBe("742,5 Mn")
    expect(compact(512_000, "tr")).toBe("512 Bin")
    expect(compact(10_360_000_000, "tr")).toBe("10,36 Mr")
    expect(compact(7_950_000_000, "en")).toBe("7.95B")
  })

  it("always gives money a unit", () => {
    expect(money(29_143_958, "TRY", { lang: "tr" })).toBe("29.143.958 TL")
    expect(money(742_493_600, "TRY", { compact: true, lang: "tr" })).toBe("742,5 Mn TL")
    expect(money(5.61, "EUR", { digits: 2, lang: "tr" })).toBe("5,61 €")
    expect(signedMoney(12_500, "TRY", { lang: "tr" })).toBe("+12.500 TL")
    expect(signedMoney(-12_500, "TRY", { lang: "tr" })).toBe("−12.500 TL")
  })

  it("puts the percent sign in front in Turkish, with fixed decimals", () => {
    expect(pct(0.382, 1, "tr")).toBe("%38,2")
    expect(pct(0.08, 1, "tr")).toBe("%8,0")
    expect(pct(0.382, 1, "en")).toBe("38.2%")
    expect(signedPct(0.12, 1, "tr")).toBe("+%12,0")
    expect(signedPct(-0.12, 1, "tr")).toBe("−%12,0")
    expect(points(0.031, 1, "tr")).toBe("+3,1 puan")
  })

  it("shows missing values as a dash, never 0 or NaN", () => {
    for (const v of [null, undefined, "", Number.NaN]) {
      expect(number(v as never)).toBe("—")
      expect(money(v as never)).toBe("—")
      expect(pct(v as never)).toBe("—")
    }
    expect(date(null)).toBe("—")
  })

  it("formats dates without shifting them", () => {
    expect(date("2026-10-03", { lang: "tr" })).toBe("03.10.2026")
    expect(date("2026-10-03", { lang: "en" })).toBe("Oct 3, 2026")
    expect(date("20261003", { short: true, lang: "tr" })).toBe("3 Eki")
    expect(dateTime("2026-10-08T04:42:00", "tr")).toBe("08.10.2026 04:42")
    expect(timeOrDate("2026-10-08T04:42:00", "tr", new Date("2026-10-08T09:00:00Z"))).toBe("04:42")
    expect(timeOrDate("2026-10-08T04:42:00", "tr", new Date("2026-10-09T09:00:00Z"))).toBe("8 Eki 04:42")
  })
})
