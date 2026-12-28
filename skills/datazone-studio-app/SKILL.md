---
name: datazone-studio-app
description: Use when planning, building, designing, restyling, reviewing or debugging a Datazone Studio App — a Vite + React app under `studio/<alias>/`, registered under `studio_apps:` in config.yml. Triggers on "build me an app / demo / cockpit for…", a brief or list of controls or KPIs to turn into an app, "studio app", adding a page, dashboard, list, detail page, form, chart, settings screen, guide or Orion assistant to one, `@/lib/datazone`, deciding whether logic belongs in an endpoint, action, flow or view, running a flow or refreshing a view from an app, choosing colours or tokens, making an app look polished or like the other apps, an app that is called shallow or "just a dashboard", or a built app that shows a blank page, 404s on its assets or returns wrong or empty data.
---

# Datazone studio apps

A studio app is a Vite + React single-page app in the project repository. Datazone builds it in a sandbox and serves it
behind the signed-in user's session, so it calls the Datazone API as that user. This file says what to read and what is
never skipped; the detail is in `references/`.

**A good app closes a loop:** the user finds something, understands it, acts on it, and sees the headline number move. If
people only need to look at numbers, build an Intelligent App (`datazone-intelligent-app`), which is far less work.

## What to read

| Job | Read, in this order |
|---|---|
| New app, or a major new area | `references/blueprint.md` → it names three more to read → write the blueprint → then the rows below as its build order reaches them |
| Before writing SQL, objects, actions or endpoints | `references/platform-limits.md` |
| Installing the kit or one of its components | `references/registry.md` |
| Data access, where logic lives, build and deploy | `references/build.md`; code for objects, flows and views: `references/api-reference.md` |
| Any page or component | `references/design.md`, then only the section you need: the page type in `references/pages.md`, the recipe in `references/patterns.md` (next table) |
| Ranked findings or recommendations | also `references/findings-apps.md` |
| Fixed controls per period and entity | also `references/control-apps.md` |
| Time series, live data | also `references/monitoring-apps.md` |
| Orion in the app: chat, explanations, drafts | `references/ai.md` |
| The in-app guide | `references/guide.md` |
| Review or migrate an existing app | `references/design.md` → `references/migration.md` |
| Blank page, 404, failed build, old or wrong data, running locally | `references/debugging.md` |

A small fix, or one page added to an app, needs only the rows it belongs to; an app without the kit gets the kit first. `patterns.md` is long; search for the heading and read that part:

| Building | `patterns.md` heading |
|---|---|
| filters, sort, page | URL filters · Table · Bulk bar |
| forms, editing | Forms · Editable grid · Unsaved edits · Toasts and alerts |
| statuses, history | Status map · Timeline and comments |
| charts, numbers, text | Chart kit · Numbers · Copy and i18n |
| Orion, loading | Orion · Data loading |

## Building a new app

1. **Blueprint.** Fill in every slot of the template in `references/blueprint.md`.
2. **Create the app** in the UI, with `datazone studio-app create`, or `POST /studio-app/create`. Pull the branch.
3. **Is the kit there?** `src/components/layout/app-shell.tsx` exists → start building (new apps have it). It does not → install it with one command,
   from `references/registry.md`. Never install `starter` over an app that has pages of its own.
4. **Data, objects, actions, endpoints**, in three pushes (`references/blueprint.md` → Build in this order); each called once
   before a page uses it.
5. **The work item first:** its list and its detail page with evidence and decision. Then the overview, Orion, the other tabs,
   settings and the guide.
6. **Check** (below), push, build, open the app and walk the loop.

## Never skipped

- Every page has a `<Route>`; `vite.config.js` has no `base`; the router's `basename` is `import.meta.env.BASE_URL`.
- Every list, lookup and instance call passes the branch. Resources are found by name, inside the project.
- SQL that takes user input lives in an endpoint, with the value in single quotes. Kit files are installed, never retyped. No keys or tokens in the app.
- The record people work on has its own page and URL. Filters live in the URL.
- Every page fills its required slots (`references/design.md` → What each page must contain).
- Colours come from tokens, text from the dictionary, numbers from `lib/format.ts`.
- The assistant is called Orion. No model, vendor, database engine or source table names in the UI.

## Check before you say it is done

```bash
cd studio/<alias> && npm install && npx tsc --noEmit && npx vitest run && npx vite build
bash <this skill>/scripts/audit.sh <project repo>/studio/<alias>/src     # what departs from the standard
bash <this skill>/scripts/depth.sh <project repo> <alias>                # what is missing
```

Each line is a place to look at, not a verdict: fix it, or say in your summary why it stays. Then go through `references/build.md` → Verifying your
work and `references/design.md` → Before you ship. Report which checks you did not run.

## What comes with the skill

- The design kit, as a shadcn registry in the same repository: a starter app and single components (`references/registry.md`).
- `examples/` — project files (`config.yml`, an object, two endpoints, a pipeline) and, in `examples/src/`, a typed module and a
  create / edit dialog for one object.
- `scripts/` — the two checks.

## Related

`datazone-pipeline` · `datazone-knowledge-object` · `datazone-endpoint` · `datazone-flow` · `datazone-api` · `datazone-project-setup`

Official docs: https://docs.datazone.co/reference/studio-apps/overview
