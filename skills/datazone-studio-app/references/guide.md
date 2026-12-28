# The in-app guide

The last tab, route `/guide`. It lets someone run the app without its author. Layout in `pages.md` → Guide.

| Part | Content |
|---|---|
| Using the app | one section per screen, its id is the `help` value of that screen's `PageHeader`; the main workflow in steps |
| How it is calculated | each rule or KPI: what it catches, the formula in words, its thresholds |
| Data sources | what is loaded, from where, how often, last load; what is synthetic |
| Orion | what it can answer, what it cannot, that it never changes data |
| Release notes | newest first, what changed for the user |

- Content is data (`lib/guide-content.ts`: sections of `{ id, title, body[] }` in both languages), not JSX, so it can be
  searched and tested. A test asserts that every `help="…"` in the app has a section.
- The page scrolls to its section itself: read `useLocation().hash` in an effect and call `scrollIntoView()` on that element.
- **Live values:** a threshold shown in the guide is read from the settings object, never copied into the text.
- Source system table names belong here, in a technical section, and nowhere else in the app.
- Screenshots, if any, are taken from the running app, with people and e-mail addresses masked.
