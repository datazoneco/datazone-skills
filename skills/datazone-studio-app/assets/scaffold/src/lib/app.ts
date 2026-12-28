/**
 * The few things that differ per app. Everything else in the kit is the same in every studio app.
 * APP_KEY prefixes localStorage keys (`<key>.lang`, `<key>.theme`), so two apps on one origin do not share them.
 */
export const APP_KEY = "myapp"

/** Language on first visit. "tr" for a Turkish audience, "en" for an international one. Both are always shipped. */
export const DEFAULT_LANG: "tr" | "en" = "en"

/** Currency of the app's amounts; `money(v)` uses it when no currency is passed. */
export const CURRENCY = "EUR"

/**
 * True when the app runs on local fixtures (`npm run dev:mock` sets VITE_MOCK=1; the rows are in dev/mock.ts). It shows the
 * sample-data banner and a demo user.
 */
export const IS_MOCK: boolean = import.meta.env.VITE_MOCK === "1"

/**
 * The Datazone agent behind the Orion panel, looked up by this exact name in the project.
 * Users never see it: the UI says "Orion" in every app.
 */
export const AGENT_NAME = "My App Assistant"
