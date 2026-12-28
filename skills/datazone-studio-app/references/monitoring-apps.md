# Monitoring apps

For sensor data, event streams, forecasts: screens that stay open and refresh. Structure as in `pages.md`.

## Freshness

- A badge in the header that **measures** freshness: live (under ~5 min), delayed (under ~2 h), stalled. Compute the
  age in the database against its own clock, not in the browser: the viewer's time zone otherwise turns a fresh
  feed red. Let the age tick up between polls.
- **Never blank a live view during a refresh.** If the inputs changed, show the skeleton: the old result answers another
  question. If the poll fired, keep the data and show a small "refreshing" mark. Drop responses to superseded requests.
- Parse timestamps with an explicit offset; a bare `2026-09-25T16:51:30` is read as browser-local time. Name the
  zone once on the page.

## Time window

- Presets (1 h · 24 h · 7 d · 30 d · all) and a drag to zoom with undo. The window is in the URL (`from`, `to`), so
  the next tab opens on the same incident and the link can be sent.
- Pick the aggregation from the window and **say which** ("3 h average") so nobody takes an average for a reading.
- A click on an event opens its page already focused on its window.

## Charts

- Uncertainty and min / max are a band (`Area` over `[min, max]`, opacity about 0.18) with the line through it. An average
  alone hides the hour that dropped to zero.
- Tint the acceptable zone, so position says whether a value is out of range. Reference lines are dashed and labelled.
- Measure the y-axis width from the longest label; counts get `allowDecimals={false}`.
- Past a few thousand points, draw on `<canvas>`; SVG becomes slow. Read the tokens with `getComputedStyle`.
- No animation on anything that refreshes.

## Alerts

- An alert is a work item with a page: acknowledge, false alarm, create a notification, each with a note.
- **Separate a data fault from a process fault.** A flat line is a stuck sensor, a planned stop is not a failure. Show
  them with their own type, not as a severity.
- State the detection rule in words, with its false-alarm rate where history allows.
