# Debugging a studio app

Load this when a build fails, a page is blank, or the app shows wrong or old data; and to run an app locally.

| Symptom | Look at |
|---|---|
| Build `ERROR` or `TIMEOUT` | the build log: `datazone studio-app builds logs <build_id>`. `Cannot find name` below; memory and `ETARGET`: `platform-limits.md` → Build |
| Blank page, or 404 on every asset | `vite.config.js` sets `base`, or `main.tsx` has no `basename={import.meta.env.BASE_URL}` |
| One page is "not found" | no `<Route>` for it in `App.tsx` |
| Old version is served | `is_stale`: push, then build |
| Another branch's data | a list, lookup or instance call without `branch` |
| Old rows after a write or a refresh | the endpoint cache: `platform-limits.md` → Endpoints |
| Exactly 500 rows, or none where there should be some | `platform-limits.md` → Queries |
| `.map is not a function` on a query result | the old SDK: last points below |
| An element renders without its colour | the token has no `@theme inline` line: `build.md` → UI components and styling |

## Known causes

**`platform-limits.md` lists behaviour that returns wrong or empty results without an error** (row cap,
`IS NOT NULL`, organisation-wide names, caching). Read it before writing SQL, objects or actions for an app.

- **`Cannot find name 'X'` in the build log is a failed build.** Declare or import `X`.
  Other type errors in the log do not fail the build.
- **A green build is not a working app.** `base`, a missing `<Route>` and a leading-slash
  asset path all build cleanly and fail in the browser.
- **The build is per branch.** An app on `feat2` reads `feat2` only if you pass `branch`.
- **`is_stale` means the branch moved on** since the served build — push then build, and
  re-build after every push you want served.
- **Statuses**: `NOT_BUILT`, `QUEUED`, `BUILDING`, `READY`, `ERROR`, `TIMEOUT`. Logs and
  errors are on the Builds tab (`GET /studio-app-build/{id}/logs`).
- **A bundle over 500 kB warns, and the build still succeeds.** Recharts alone crosses it;
  the warning is not the failure you are looking for.
- **Opening an app counts as a session**, and a `STUDIO_APP_SESSION` quota on the
  organisation, project, user or app answers `429` on the app's `index.html` once reached. That
  is a quota for an admin to raise, not a build problem. Reopening the same app on the same
  branch within ten minutes is the same session.
- **Deleting the app removes its directory** as well as the `config.yml` entry, in one commit. The CLI's help
  says the directory stays; it does not. Git history is the only way back.
- **Cross-organisation access is refused**, not merely hidden: an app is served only to
  users in its own organisation.
- **The SDK is vendored per app**, so an app created a while ago carries an older copy. If
  `executeQuery` in `src/lib/datazone.ts` reads `return apiFetch<T[]>("/dataset/query", …)` it
  predates the response envelope and returns the whole object while typed as rows — it compiles
  and fails on the first `.map`. Replace that one function with the current version.
- **Do not commit secrets.** The bundle is public to anyone who can open the app.

## Local development

`npm run dev` renders the app, but `BASE_URL` is `/`, so the SDK resolves the API to `/api`, which the dev server does
not serve. The design kit's `vite.config.js` has a proxy for that. It reads the key from the environment, so the key
never reaches the bundle:

```bash
DZ_DEV_PROXY=1 DATAZONE_HOST=https://<your-host> DATAZONE_API_KEY=… npx vite
```

Every request then runs as the owner of the key, writes included. Do not add `--host`.
