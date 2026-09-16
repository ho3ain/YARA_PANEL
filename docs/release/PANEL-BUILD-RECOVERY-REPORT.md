# PANEL BUILD RECOVERY REPORT — YARA Operations Panel (`salamat_panel`)

*Task: emergency build recovery / router integrity fix. Report date: 2026‑09‑17.*
*Verification style: every claim below was re-executed against the real repository, the real
PostgreSQL, the real backend and a real headless Chromium. Previous reports were treated as
claims, not evidence.*

---

## 1. Executive summary

The nine reported `Module not found` errors **do not reproduce at the current HEAD of this
repository**: all nine files exist at the canonical `src/pages/Admin/…` paths, the router imports
them from there, the production build exits `0`, and the panel serves on port **3001**. The
reported symptom is a **working-tree/checkout condition**, not a defect in the committed tree —
root cause and recovery commands in §4.

Running the panel for real against a real backend then exposed **five genuine defects that no
previous report had found**, three of them severe enough that the product could be described as
"not running properly":

| # | Sev | Defect | User-visible effect before the fix |
|---|-----|--------|-----------------------------------|
| B1 | P1 | All **nine** `adminApi.js` functions passed their filters as `params` (path substitution) instead of `query`, so every value was silently discarded before the request left the browser | `/admin/analytics` always answered **HTTP 400 `ANALYTICS.WORKSPACE_NOT_ALLOWED`** (the required `workspace` never arrived); admin users/audit/organizations/pharmacies/doctors/verifications lists ignored search, filters and pagination; the audit **CSV export exported an unfiltered set** while the UI showed a filtered one |
| B2 | P1 | `notificationAdminApi.js` referenced `ENDPOINTS.notificationChannelStatus` — the entry lives in the `contentAdmin` group, so the value was `undefined` and `buildPath()` threw inside the React Query `queryFn` | `/admin/notifications` could **never** render channel status; it showed its error alert on every load, forever. Its unit test mocks the whole API module, which is why nothing caught it |
| B3 | P1 | `LoginForm` hard-coded `navigate("/dashboard")`; `/dashboard` is a legacy alias that always redirects to `/pharmacy` | After a **successful** login, `admin`, `support` and `doctor` all landed on **«۴۰۳ / دسترسی مجاز نیست»**. Only a pharmacist arrived anywhere useful. Proven live in a browser for all four roles |
| B4 | P2 | The two public doors were untranslated template copy: "Welcome Back", "Access your **pharmacist dashboard** and manage your pharmacy easily.", "Sign in to your account", "Email", "Password", "Login", "Create Account", "Registration Successful 🎉" | The front door of a Persian-first RTL operations panel was English and misdescribed the product |
| B5 | P3 | The breadcrumb trail mapped only 9 segments and echoed the raw URL fragment for everything else | `/admin/analytics` showed "**analytics**", `/admin/notifications` showed "**notifications**", `/admin/users/<uuid>` showed the **bare UUID** |

All five are fixed, each with a regression test, and each verified **live in a browser against the
real backend** (before/after evidence in §16). Nothing was mocked, stubbed, placeholder-ed or
removed to achieve this; no route was deleted; no backend code was changed.

**Verdict: `PANEL BUILD RECOVERY — COMPLETE WITH DEFERRED WARNING`** (§20).

---

## 2. Initial state

```
repository   salamat_panel  (YARA Operations Panel)
branch       main
HEAD         dc1e6ab  feat(dev): the panel dev server runs on 3001, and the README tells the truth
working tree clean (0 modified, 0 untracked) before this task started
previous     d112fdf  fix(build): the fail-closed env gate can now see .env.local, as documented
             a9fe397  test(taxonomy): replace direct node access with role-based row queries
             74f98a4  test(repo): guard every relative import, casing and route in the panel
             3fff3b0  fix(repo): collapse duplicate Admin/admin page trees onto one canonical path
             89b9bbc  phase 12 ok        ← the last commit where the reported errors were real
```

`dc1e6ab` was already pushed to `origin/main` before this task; this task added one further commit
(§19) which, per instruction, was **not** pushed.

---

## 3. Exact errors reported

```
Module not found: ../pages/Admin/SupportAdminPage
Module not found: ../pages/Admin/content/AdminArticlesPage
Module not found: ../pages/Admin/notifications/AdminNotificationsPage
Module not found: ../pages/Admin/analytics/AdminAnalyticsPage
Module not found: ../pages/Admin/content/AdminArticleDetailPage
Module not found: ../pages/Admin/content/AdminTaxonomyPage
Module not found: ../pages/Admin/content/AdminSegmentsPage
Module not found: ../pages/Admin/content/AdminJourneysPage
Module not found: ../pages/Admin/content/AdminCampaignsPage

WARNING: Failed to parse source map from
  node_modules/stylis-plugin-rtl/src/stylis-rtl.ts   (ENOENT)
```

**Reproduction result at HEAD `dc1e6ab`: NOT REPRODUCIBLE.**

```
$ ls src/pages/Admin/SupportAdminPage.jsx                       → EXISTS
  (…all nine checked individually — all EXIST, all .jsx)
$ git ls-tree -r dc1e6ab --name-only | grep -c '^src/pages/Admin/'   → 28
$ git ls-tree -r dc1e6ab --name-only | grep -c '^src/pages/admin/'   → 0
$ npm run build                                                 → exit 0
```

The `stylis-plugin-rtl` warning **does** reproduce (every build and every dev compile) and is a
third-party packaging defect — root cause and why it is non-functional in §9.

---

## 4. Root cause for each of the nine imports

Classification against the requested taxonomy (`A` exists elsewhere · `B` renamed · `C` deleted by
accident · `D` only in another branch/commit · `E` stale router path · `F` never committed ·
`G` wrong casing/path · `H` other):

**At HEAD: none of the nine is missing.** All nine resolve, and the router imports them from the
canonical tree:

```
src/router/index.jsx:32  import SupportAdminPage        from "../pages/Admin/SupportAdminPage";
src/router/index.jsx:33  import AdminArticlesPage       from "../pages/Admin/content/AdminArticlesPage";
src/router/index.jsx:34  import AdminNotificationsPage  from "../pages/Admin/notifications/AdminNotificationsPage";
src/router/index.jsx:35  import AdminAnalyticsPage      from "../pages/Admin/analytics/AdminAnalyticsPage";
src/router/index.jsx:36  import AdminArticleDetailPage  from "../pages/Admin/content/AdminArticleDetailPage";
src/router/index.jsx:37  import AdminTaxonomyPage       from "../pages/Admin/content/AdminTaxonomyPage";
src/router/index.jsx:38  import AdminSegmentsPage       from "../pages/Admin/content/AdminSegmentsPage";
src/router/index.jsx:39  import AdminJourneysPage       from "../pages/Admin/content/AdminJourneysPage";
src/router/index.jsx:40  import AdminCampaignsPage      from "../pages/Admin/content/AdminCampaignsPage";
```

**Why the reporter sees them anyway — `E` + `G` + `H` (checkout collision), with evidence:**

1. Up to and including `89b9bbc`, the repository tracked the same nine pages **twice**: once under
   `src/pages/Admin/…` and once under `src/pages/admin/…`, and the router imported some of them from
   the lowercase spelling.
2. The two trees were **byte-identical**. Verified by blob hash at `89b9bbc` — all nine pairs share
   one blob:
   ```
   IDENTICAL blob  SupportAdminPage              IDENTICAL blob  content/AdminJourneysPage
   IDENTICAL blob  analytics/AdminAnalyticsPage  IDENTICAL blob  content/AdminSegmentsPage
   IDENTICAL blob  content/AdminArticleDetailPage IDENTICAL blob content/AdminTaxonomyPage
   IDENTICAL blob  content/AdminArticlesPage     IDENTICAL blob  notifications/AdminNotificationsPage
   IDENTICAL blob  content/AdminCampaignsPage
   ```
3. Commit `3fff3b0` fixed this the correct way: it **deleted the lowercase tree** (16 files) and
   repointed the router at `pages/Admin`:
   ```
   D src/pages/admin/SupportAdminPage.jsx            D src/pages/admin/content/AdminJourneysPage.jsx
   D src/pages/admin/analytics/AdminAnalyticsPage.jsx D src/pages/admin/content/AdminSegmentsPage.jsx
   D src/pages/admin/content/AdminArticleDetailPage.jsx D src/pages/admin/content/AdminTaxonomyPage.jsx
   D src/pages/admin/content/AdminArticlesPage.jsx   D src/pages/admin/content/AdminTaxonomyPage.test.jsx
   D src/pages/admin/content/AdminCampaignsPage.jsx  D src/pages/admin/content/audienceDsl.js
   D src/pages/admin/notifications/AdminNotificationsPage.jsx   … (16 D total)
   M src/router/index.jsx                            A src/__repoChecks__/pathCasing.test.js
   ```
4. On a **case-insensitive filesystem** (Windows and default macOS), `src/pages/admin/X.jsx` and
   `src/pages/Admin/X.jsx` are the *same file*. When such a checkout fast-forwards over `3fff3b0`,
   git removes the lowercase paths — and with them the physical files the capital-A imports need.
   The result is precisely the reported output: a **capital-A** router (post-`3fff3b0`) whose nine
   page files are gone from disk. The capital spelling in the reporter's paste is the fingerprint;
   a pre-`3fff3b0` checkout would have printed lowercase paths instead.
   *Sandbox limitation, stated plainly:* this environment is case-sensitive ext4 and `mkfs.vfat` /
   `losetup` are unavailable, so the collision could not be re-enacted on a real case-insensitive
   volume. A scratch clone with `core.ignorecase=true` was used to confirm that git itself keeps the
   two spellings separate; steps 2–4 above are the evidence, and the classification is
   **reasoned-from-evidence, not observed-on-a-Mac/Windows volume**.

**Recovery on the affected machine** (no repository change is needed — the files are committed):

```bash
cd salamat_panel
git fetch origin && git status          # expect: deleted files under src/pages/Admin
git checkout -- src/pages/Admin         # restores the committed content
git log --oneline -1                    # expect dc1e6ab or newer
rm -rf node_modules build && npm ci     # clear any stale artifacts
npm run build                           # exit 0
```
If `git status` still reports a case conflict, re-clone into an empty directory (a case-insensitive
volume cannot hold both spellings, which is what produced the damage).

**Recurrence guard (already committed at `74f98a4`, extended in this task):**
`src/__repoChecks__/importsAndRoutes.test.js` resolves *every* relative import in `src`, `browser`
and `scripts` against the real filesystem **with exact on-disk casing**, pins the router to the
canonical `pages/Admin` tree, and cross-checks sidebar paths and hard-coded navigation targets
against declared routes. Verified to have teeth during the previous engagement: reintroducing one
lowercase `../pages/admin/` import failed two tests and named the offending specifier.

---

## 5. Files changed by this task

| File | Why it was necessary |
|---|---|
| `src/api/adminApi.js` | **B1** — the nine admin functions now pass their filters as `query` (axios query string) instead of `params` (path substitution). Header comment documents the wire invariant. No signature, endpoint or contract changed |
| `src/api/notificationAdminApi.js` | **B2** — reference corrected to `ENDPOINTS.contentAdmin.notificationChannelStatus`, the entry that actually exists |
| `src/components/auth/LoginForm.jsx` | **B3** — post-login navigation is now `"/"`, i.e. the router's `HomeRedirect` → `defaultWorkspacePath(user.role)`, the same single source of truth the route guards use. **B4** — Persian copy (`ورود`, `ایمیل`, `رمز عبور`, Persian fallback error) |
| `src/pages/Login/LoginPage.jsx` | **B4** — Persian copy; the panel is described truthfully (four staff workspaces) instead of as a "pharmacist dashboard" |
| `src/pages/Register/RegisterPage.jsx`, `src/components/auth/RegisterForm.jsx` | **B4** — Persian copy on the other public door (pharmacist registration). Logic untouched, including the OPS‑072 "no license_number at registration" rule |
| `src/layouts/OperationsShell.jsx` | **B5** — `SEGMENT_LABELS` now covers every static segment of the real route tree, `PATH_LABELS` disambiguates `/admin/support` (admin page) from `/support` (workspace), and identifier segments render «جزئیات» instead of a raw UUID. Both maps exported for the repo check |
| `browser/helpers.js` | The E2E login helper selects the real labels (`ایمیل`, `رمز عبور`, button `ورود`) instead of the removed English ones |
| `src/api/__tests__/adminApiWire.test.js` *(new)* | Wire-level regression for **B1**: mocks at the axios adapter boundary and asserts the serialized URI, so a config object axios would drop cannot pass. Includes a test that documents the old `params` shape sends **no** query at all |
| `src/__repoChecks__/apiQueryParams.test.js` *(new)* | Static guard for the whole bug class: resolves every `ENDPOINTS` reference in `src` against the registry, and fails if any call site passes `params` to a placeholder-free path or leaves a `{placeholder}` unfilled |
| `src/components/auth/LoginForm.test.jsx` *(new)* | Regression for **B3** + **B4**: role-aware landing (never the `/dashboard` → `/pharmacy` alias), credentials sent to the real endpoint, tokens stored from the server response, the server's own refusal message surfaced, Persian-first labels |
| `src/layouts/OperationsShell.test.jsx` | **B5** tests: no English fragment in the trail, `/admin/support` ≠ `/support`, UUID → «جزئیات» |
| `src/__repoChecks__/importsAndRoutes.test.js` | Added: every static route segment has a Persian breadcrumb label; identifier-segment rule exists and the router really has id routes |
| `CHANGELOG.md` | Entry for this recovery |
| `docs/release/PANEL-BUILD-RECOVERY-REPORT.md` | This report |

**No route, page, feature, test, guard or backend file was removed or weakened.** `git diff` was
reviewed line by line before committing.

---

## 6. Was any route removed?

**No.** The route table is unchanged by this task: 49 `<Route>` declarations, 29 sidebar entries
(all with a matching route), 26 hard-coded navigation targets (all matching a declared route), 50
route components (none undefined). Verified by `src/__repoChecks__/importsAndRoutes.test.js`.

The legacy alias routes (`dashboard`, `prescriptions`, `refill-requests`, `pharmacy-profile`,
`user-profile` → their `/pharmacy/...` equivalents) were **kept**: they are compatibility redirects
for old links, and removing routes requires evidence of obsolescence, which does not exist here.
What changed is that the login form no longer *depends* on one of them (§5, B3).

---

## 7. Evidence for restored implementations

No implementation had to be restored from history: at HEAD all nine pages exist, are imported, are
routed, are reachable in the sidebar and are exercised by their own unit tests. The nine features
were each verified as **existing and live** (§16) rather than assumed from documentation:

| Feature | Page file | Route | Sidebar | API hook → endpoint | Backend | Tests | Live result |
|---|---|---|---|---|---|---|---|
| Support Admin | `pages/Admin/SupportAdminPage.jsx` | `/admin/support` | «مدیریت پشتیبانی» | `supportApi` → `/admin/support/*` | `@Roles(ADMIN)` + permissions | `SupportAdminPage.test.jsx` | renders, 200 |
| Admin Articles | `pages/Admin/content/AdminArticlesPage.jsx` | `/admin/content` | «مقاله‌ها» | `contentAdminApi` → `/content/admin/articles` | `@Roles(ADMIN)` | `AdminContentPages.test.jsx` | renders, 200 (`total: 0` — honest empty state) |
| Admin Notifications | `pages/Admin/notifications/AdminNotificationsPage.jsx` | `/admin/notifications` | «اعلان‌ها» | `useNotificationChannelStatus` → `/admin/notifications/channel-status` | `@Roles(ADMIN)` | `AdminNotificationsPage.test.jsx` | **200 after B2 fix**; truthful «تنظیم نشده» for unconfigured channels |
| Admin Analytics | `pages/Admin/analytics/AdminAnalyticsPage.jsx` | `/admin/analytics` | «تحلیل عملیات» | `useAdminAnalyticsSummary` → `/admin/analytics/summary` | `@Roles(ADMIN)`, `workspace` required | `AdminAnalyticsPage.test.jsx` | **200 after B1 fix**; honest empty-range note |
| Admin Article Detail | `pages/Admin/content/AdminArticleDetailPage.jsx` | `/admin/content/new`, `/admin/content/articles/:id` | via articles list | `contentAdminApi.articleDetail` | `@Roles(ADMIN)` | `AdminContentOps92.test.jsx` | create form renders; unknown id → server 404 rendered truthfully |
| Admin Taxonomy | `pages/Admin/content/AdminTaxonomyPage.jsx` | `/admin/content/taxonomy` | «تاکسونومی» | `contentAdminApi` topics | `@Roles(ADMIN)` | `AdminTaxonomyPage.test.jsx` | renders, 200 |
| Admin Segments | `pages/Admin/content/AdminSegmentsPage.jsx` | `/admin/content/segments` | «سگمنت‌ها» | `contentAdminApi.segmentsList` | `@Roles(ADMIN)` | `AdminContentOps92.test.jsx` | renders, 200 |
| Admin Journeys | `pages/Admin/content/AdminJourneysPage.jsx` | `/admin/content/journeys` | «سفرهای سلامت» | `contentAdminApi` journeys | `@Roles(ADMIN)` | `AdminContentOps92.test.jsx` | renders, 200 |
| Admin Campaigns | `pages/Admin/content/AdminCampaignsPage.jsx` | `/admin/content/campaigns` | «کمپین‌ها» | `contentAdminApi.campaignsList` | `@Roles(ADMIN)` | `AdminContentOps92.test.jsx` | renders, 200 |

Authorization was **not** touched: the panel's `RequireRole`/`RequirePermission` remain UX-level
gates and the backend remains the sole authority (the 403s in §16 are the server's, rendered
truthfully).

---

## 8. Repository-wide unresolved-import audit

| Audit | Scope | Result |
|---|---|---|
| Relative import resolution + exact on-disk casing | every `.js/.jsx/.ts/.tsx` under `src`, `browser`, `scripts` | **331 imports → 0 unresolved, 0 case mismatch** |
| `ENDPOINTS.*` reference resolution | every non-test file in `src` | **114 references → 1 unresolved** (`notificationAdminApi.js`, B2) → **fixed, now 0** |
| `request()` parameter shape | 96 call sites in `src/api` | **9 wrong** (all in `adminApi.js`, B1) → **fixed, now 0** |
| Router ↔ sidebar ↔ navigation targets | 49 routes / 29 sidebar entries / 26 nav targets / 50 components | **0 dead links, 0 undefined components** |
| Dynamic / lazy imports | whole repo | none in use (`React.lazy` is not used; all route components are static imports, so a missing module is a **build** error, never a runtime chunk failure) |
| Duplicate page trees | `src/pages/**` | `pages/Admin` 28 files, `pages/admin` **0** |

Both audits are now permanent repo checks (`importsAndRoutes.test.js`, `apiQueryParams.test.js`) and
both were **mutation-tested**: re-introducing a lowercase import, the undefined endpoint reference,
or the old `{ params }` shape makes them fail with the offending `file:line` named.

---

## 9. `stylis-plugin-rtl` source-map warning — root cause

```
WARNING in ./node_modules/stylis-plugin-rtl/dist/stylis-rtl.js
Module Warning (from ./node_modules/source-map-loader/dist/cjs.js):
Failed to parse source map from '.../stylis-plugin-rtl/src/stylis-rtl.ts': ENOENT
```

* **Installed version:** `2.1.1` — and `npm view stylis-plugin-rtl versions --json` confirms **2.1.1
  is the latest published release**, so "upgrade" is not available.
* **Mechanism:** the published tarball ships `dist/stylis-rtl.js.map` with
  `"sources": ["../src/stylis-rtl.ts"]` and **no `sourcesContent`**, while `src/` is **not** in the
  tarball. webpack's `source-map-loader` follows `sources`, finds nothing, and warns.
* **Install integrity:** not corrupt. `npm install` → "up to date"; `npm ls --depth=0` → no missing,
  invalid or unmet dependency; `package-lock.json` unmodified by this task; the package's own
  `dist/stylis-rtl.js` loads and works.
* **Compatibility with the MUI/Emotion setup:** correct and required. `DesignSystemProvider.jsx`
  builds `createCache({ key: "muirtl", stylisPlugins: [stylisPluginRtl] })`, which is what mirrors
  MUI/Emotion component styles for `direction: rtl`. Removing it would break RTL styling — a real
  functional regression — so it stays.
* **Impact:** cosmetic. Build exit code `0`, bundle unaffected, dev server compiles, and the whole
  live smoke suite (§16) ran with zero style/RTL anomalies.
* **Why it is not silenced:** the only one-line suppression is `GENERATE_SOURCEMAP=false`, which
  would also discard **this panel's own** production source maps — trading a real debugging
  capability for hiding a third-party packaging defect. Editing `node_modules` (or a
  `patch-package`/`postinstall` mutation) was rejected: it is not committed, not reproducible and
  would silently diverge from the lockfile. Disabling `source-map-loader` globally was rejected for
  the same reason — it would hide genuine source-map problems in first-party code.
* **Documented where a developer will see it:** `README.md` → "Known build warning", and in a comment
  at the point of use in `src/app/DesignSystemProvider.jsx`.
* **Resolution path:** disappears by itself when upstream publishes a build with `sourcesContent`
  (or without the dangling `sources` entry). This is the deferred warning behind the verdict.

---

## 10. Port 3001 verification

`npm start` is `node scripts/start.js`, which defaults `PORT` to **3001** in node before spawning
the real `react-scripts start` (no shell prefix, so it behaves identically on Windows; an explicit
`PORT` in the environment still wins).

Observed in this task:

```
$ BROWSER=none npm start
[panel] dev server port 3001 (default)
[panel] API origin configured (from .env.local)
webpack compiled with 1 warning            ← the documented stylis warning
$ curl -o /dev/null -w '%{http_code}' http://127.0.0.1:3001/     → 200
   <html lang="fa"> … <title>پنل عملیات سلامت</title> … <div id="root">
$ ss -ltnp | grep 3000   → the backend only; nothing else claims 3000
$ PORT=3007 npm start    → "[panel] dev server port 3007 (PORT from the environment)"
```

* `REACT_APP_API_URL` is untouched by the port change: it is read from the environment/`.env*` files
  exactly as before, and the runtime gate in `src/api/client.js` still refuses to boot without it.
* No production API URL is hard-coded anywhere; the only origins in the repo are `.env.example`'s
  `https://api.example.com` placeholder and the local `.env.local` (gitignored, never committed).
* Production build, environment validation and API base-URL behaviour are all in §12–§13.
* Playwright's default `baseURL` is `http://127.0.0.1:3001` (`E2E_PANEL_URL` still overrides).

---

## 11. Environment / install integrity

```
$ npm install --no-save --no-audit --no-fund     → "up to date in 2s"
$ npm ls --depth=0                               → 23 direct deps, no missing/invalid/unmet
$ node -v / npm -v                               → v20.20.2 / 10.8.2
$ react-scripts                                  → 5.0.1
$ package.json / package-lock.json               → unmodified by this task
```

The runtime smoke needed a real platform, which was provisioned from scratch in this sandbox:
PostgreSQL 17.10 + Redis 8.0.2 installed and started, database `salamat_application` created,
**39 migrations applied**, backend built (`nest build`, exit 0) and run, plus a dedicated
`salamat_preflight` database (also 39 migrations) with a second backend instance on port **3300** —
the topology the panel's own E2E harness expects. QA accounts were seeded with the repository's own
`qa/seed-qa-accounts.mjs`, which authenticates every account through the real `POST /auth/login`.

---

## 12. Test results

```
$ CI=true npm run test:ci
Test Suites: 50 passed, 50 total
Tests:       340 passed, 340 total
Snapshots:   0 total
```

Baseline before this task: 47 suites / 314 tests. **Added: 3 suites, 26 tests. Removed, skipped or
weakened: none.** Coverage thresholds (`statements 25 / branches 22 / functions 15 / lines 25`) still
pass — `--coverage` run exited 0.

New/extended suites: `src/api/__tests__/adminApiWire.test.js` (8), `src/__repoChecks__/apiQueryParams.test.js` (6),
`src/components/auth/LoginForm.test.jsx` (5), `src/layouts/OperationsShell.test.jsx` (+3),
`src/__repoChecks__/importsAndRoutes.test.js` (+2).

**Repository E2E suite (real browser, real backend, real PostgreSQL, no mocks):**

```
$ E2E_API_URL=http://127.0.0.1:3300 … npm run test:browser
[ops112] seeded run OPS112mu4pfimx
  ✓  FLOW A: support agent answers and progresses a real ticket        (3.3s)
  ✓  FLOW B: pharmacist approves a pending refill and sees the refetched state (1.7s)
  ✓  FLOW C: doctor sees exactly his connected patient and its honest overview (2.9s)
  ✓  FLOW D: admin filters the audit center and opens the real ticket event    (1.7s)
[ops112] cleaned run OPS112mu4pfimx
  4 passed (10.5s)      → exit 0
```

Re-run **after** the Persian label change and the redirect fix, proving the E2E helper update is
correct and the login change does not break any flow.

---

## 13. Build result

```
$ REACT_APP_API_URL=https://api.example.com npm run build   → exit 0
  REACT_APP_API_URL is set (from process environment) — building against the configured origin.
$ npm run build            (origin only in .env.local)      → exit 0
  REACT_APP_API_URL is set (from .env.local) — building against the configured origin.
  The build folder is ready to be deployed.
$ env -u REACT_APP_API_URL npm run build                    → exit 1  (fail-closed, as designed)
  Missing required environment variable(s): REACT_APP_API_URL
  Refusing to build the Operations Panel without a real API origin.
  (looked in: process env, then .env.production.local, .env.local, .env.production, .env)
```

**0 webpack errors.** The single warning is the documented `stylis-plugin-rtl` source-map notice (§9).

---

## 14. Lint result

```
$ npm run lint        (eslint src --ext .js,.jsx)
→ exit 0, 0 errors, 0 warnings
```

---

## 15. Type-check result

**Not applicable.** The panel is JavaScript/JSX (Create React App, `react-scripts@5.0.1`); there is
no `tsconfig.json`, no `.ts/.tsx` source file and no type-check script in `package.json`. The
TypeScript project in this platform is the backend (`salamat_backend`), which was **not** modified by
this task; its `nest build` did exit `0` when the smoke environment was provisioned (§11).

---

## 16. Runtime smoke result

Executed against the **production bundle** (`npm run build` output served on `:3001`) and, for the
login/E2E checks, against the **dev server** on `:3001` — both talking to the real backend on
`:3300` and the real PostgreSQL. Sessions were created by real `POST /auth/login` through the real
UI; seeded rows were deleted afterwards.

**Aggregate: 24 route visits → 0 blank screens, 0 runtime page errors, 0 chunk/import failures,
0 unexpected authorizations, 3 role gates rendered exactly as designed.**

| Route (as visited) | Landed on | Blank | Console/page errors | Result |
|---|---|---|---|---|
| `/login` (unauthenticated) | `/login` | no | none | Persian login door renders (B4 fixed) |
| `/admin` with no session | `/login` | no | none | `RequireAuth` redirect works |
| login as admin via the UI | `/` → `/admin` | no | none | **B3 fixed** (was `/pharmacy` → 403) |
| `/admin` | `/admin` | no | none | «نمای کلی پلتفرم», real aggregates |
| `/admin/users` | same | no | none | `200 /admin/users?page=1&limit=10` — **B1 fixed** (was no query at all) |
| `/admin/users/<uuid>` | same | no | none | crumb «کاربران / **جزئیات**» — **B5 fixed** (was the raw UUID) |
| `/admin/audit` | same | no | none | 1589 chars of real audit rows; FLOW D proves filters work |
| `/admin/organizations` | same | no | none | renders |
| `/admin/support` | same | no | none | crumb «مدیریت پلتفرم / **مدیریت پشتیبانی**» |
| `/admin/verifications` | same | no | none | renders |
| `/admin/content` | same | no | none | `200`, honest empty list (`total: 0`) |
| `/admin/content/new` | same | no | none | article form renders |
| `/admin/content/articles/<unknown-uuid>` | same | no | none | server `404` → the page's truthful not-found state, no crash |
| `/admin/notifications` | same | no | none | **B2 fixed**: `200 /admin/notifications/channel-status`, 1424 chars, «تنظیم نشده» rendered honestly for unconfigured channels |
| `/admin/analytics` | same | no | none | **B1 fixed**: `200 /admin/analytics/summary?workspace=support&from=…` (was `400`), honest empty-range note |
| `/admin/content/segments` | same | no | none | renders |
| `/admin/content/journeys` | same | no | none | renders |
| `/admin/content/campaigns` | same | no | none | renders |
| `/admin/content/taxonomy` | same | no | none | renders |
| `/pharmacy` **as admin** | same | no | none | «۴۰۳ دسترسی مجاز نیست» — role gate as designed |
| `/doctor` **as admin** | same | no | none | «۴۰۳ دسترسی مجاز نیست» — role gate as designed |
| `/admin` **as support** | same | no | none | «۴۰۳ دسترسی مجاز نیست» — role gate as designed |
| `/support`, `/support/tickets` **as support** | same | no | none | real workspace, real ticket inbox (FLOW A passes end-to-end) |
| `/support/faq` **as support** | same | no | none | server answers `403` on `/content/articles` → page renders its documented permission state (see §18) |

**Login landing per role, verified live before and after B3:**

| Role | Before the fix | After the fix |
|---|---|---|
| admin | `/pharmacy` → «۴۰۳ دسترسی مجاز نیست» | `/admin` → «نمای کلی پلتفرم» |
| support | `/pharmacy` → «۴۰۳ دسترسی مجاز نیست» | `/support` → support workspace |
| doctor | `/pharmacy` → «۴۰۳ دسترسی مجاز نیست» | `/doctor` → «فضای کاری پزشک» |
| pharmacist | `/pharmacy` (correct, by luck) | `/pharmacy` (unchanged) |

**API origin:** every observed request went to the configured `REACT_APP_API_URL`
(`http://localhost:3300` in this environment) — no hard-coded origin, no proxy fallback, no
`localhost` default baked into the bundle.

Full manual QA (the Owner Manual runbook) was deliberately **not** performed — out of scope for this
task, as instructed.

---

## 17. Remaining warnings / errors

| Item | Kind | Status |
|---|---|---|
| `stylis-plugin-rtl` source-map `ENOENT` | third-party packaging defect | **Deferred**, documented (§9). Exit code 0, no functional impact, no safe elimination available at the repository level |
| `DEP_WEBPACK_DEV_SERVER_ON_AFTER_SETUP_MIDDLEWARE` / `…BEFORE…` | deprecation notices from `react-scripts@5.0.1` + webpack-dev-server 4 | Pre-existing, dev-only, cosmetic; fixing them means ejecting or replacing CRA — out of scope |
| npm transitive deprecations during install (`svgo`, `eslint@8`, `glob@10`, …) | transitive dependencies of `react-scripts` / MUI | Pre-existing, not first-party, untouched |
| webpack errors | — | **0** |
| ESLint errors / warnings | — | **0 / 0** |
| Failing tests | — | **0** |

---

## 18. Deferred issues (found, evidenced, deliberately not "fixed" here)

1. **`/support/faq` receives `403` for the support role — BY DESIGN, needs a product decision, not a
   code change.** The backend guards `GET /content/articles` with
   `@Roles(PATIENT, CAREGIVER, ADMIN)` (`content.controller.ts:56`), and the panel's own
   `FaqPage.jsx` docstring already records this: *"403 renders «مجاز نیستید» — the locked content
   reader roles (PATIENT/CAREGIVER/ADMIN) exclude role `support`; this is a PERMISSION state, never
   rendered as an empty list."* Verified live: admin `200`, support `403`, and the page renders its
   permission state truthfully. Changing the backend's authorization was **not** done (it would widen
   access to published content for a role the locked contract excludes); changing the panel to hide
   the page would be a UX decision for the product owner. **Recommendation:** either grant support a
   read role on published KB content, or drop `/support/faq` from the support workspace and keep the
   canned-response surface admin-only.
2. **`UserProfilePage.jsx:92` still navigates to the legacy `/dashboard` alias.** Harmless today:
   that page is reachable only inside the pharmacy workspace, and the alias resolves to `/pharmacy`,
   which is the correct destination for the only role that can reach it. Left untouched to avoid an
   unrelated change; worth aligning with `"/"` in a future cleanup.
3. **Backend ticket routing requires `SUPPORT_ORG_ID` once more than one active support organization
   exists.** Observed while bringing the stack up: `POST /support/tickets` answered
   `503 SUPPORT_ROUTING_UNAVAILABLE — "zero or multiple active support organizations"`. This is a
   documented backend configuration requirement, not a panel defect (the panel renders the 503
   truthfully). Any environment that seeds more than one support org must set `SUPPORT_ORG_ID`.
   Recorded here because it silently blocks support flows during QA setup.
4. **Admin breadcrumbs for `/admin/content`** read «محتوا» while the sidebar entry for the same path
   reads «مقاله‌ها». Both are truthful (the workspace vs. its landing list); left as is to avoid
   churn. Cosmetic.
5. **Sandbox memory ceiling (1.9 GB total).** The webpack dev server was OOM-killed (`exit 137`)
   twice while a backend, PostgreSQL, Redis and Chromium were also resident. This is an environment
   limit, not a panel defect: the final smoke was therefore run against the production bundle, and
   the dev server was separately verified on 3001 (§10). On a normal developer machine this does not
   apply.

---

## 19. Truthfulness check, git safety, final state

**Truthfulness scan of every file changed by this task** (`mock`, `mocked`, `fake`, `sample`, `demo`,
`placeholder`, `lorem`, `Math.random`, `DEV_MODE`, `localhost` fallback, hard-coded KPI, fabricated
API response): the only matches are inside **comments** — the word "placeholder" describing URL path
placeholders, a pre-existing comment stating the panel does *not* fake a backend rule, and a comment
explaining that a page's unit test mocks its API module. **No fake, sample, demo or placeholder
capability was introduced; no number is computed or invented client-side; no API response is
fabricated.** Every value rendered in the smoke came from the real backend over HTTP.

Temporary smoke harnesses were written outside the repository's tracked surface and **deleted**; the
final working tree contains no scratch files. Generated credentials were read from gitignored files
into process memory only and never printed, committed or copied into this report.

```
$ git status --porcelain           (before commit)
 M browser/helpers.js
 M src/__repoChecks__/importsAndRoutes.test.js
 M src/api/adminApi.js
 M src/api/notificationAdminApi.js
 M src/components/auth/LoginForm.jsx
 M src/components/auth/RegisterForm.jsx
 M src/layouts/OperationsShell.jsx
 M src/layouts/OperationsShell.test.jsx
 M src/pages/Login/LoginPage.jsx
 M src/pages/Register/RegisterPage.jsx
 M CHANGELOG.md
?? docs/release/PANEL-BUILD-RECOVERY-REPORT.md
?? src/__repoChecks__/apiQueryParams.test.js
?? src/api/__tests__/adminApiWire.test.js
?? src/components/auth/LoginForm.test.jsx

$ git status --porcelain           (after commit)
(empty — clean working tree)
```

`.env.local` (local API origin) and `build/`, `coverage/`, `node_modules/` remain **gitignored** and
were never staged. No unrelated user work was touched; `salamat_backend` (`c2157da`) and
`salamat_patientApp` (`d9e3f69`) are unmodified and clean.

**Commit:** `fix(panel): restore router and build integrity` — hash recorded in §20 below and in
`git log`. **Not pushed** (push was not requested for this task).

---

## 20. Final verdict

```
npm run build exits 0 ................................. YES  (§13)
no unresolved import remains .......................... YES  (§8: 331 imports, 114 ENDPOINTS refs → 0)
router integrity passes ............................... YES  (§8: 49 routes, 0 dead links, 0 undefined)
panel starts on http://localhost:3001 ................. YES  (§10, §16)
no runtime import crash exists ........................ YES  (§16: 24 visits, 0 chunk/runtime errors)
tests pass against the repository baseline ............ YES  (§12: 50/340 + E2E 4/4, none weakened)
no fake functionality was introduced .................. YES  (§19)
0 webpack errors ...................................... YES
0 relevant warnings ................................... NO   — one deferred third-party
                                                               source-map warning (§9, §17)
```

# PANEL BUILD RECOVERY — COMPLETE WITH DEFERRED WARNING

*The deferred warning is the `stylis-plugin-rtl@2.1.1` source-map notice: an upstream packaging
defect in the latest published release, cosmetic (build exit 0, bundle and RTL styling unaffected),
documented in `README.md` and at the point of use, and deliberately not silenced by discarding this
panel's own production source maps.*

**Scope boundary honoured:** this report covers the panel build/run gate only. No full release QA was
performed, and **no claim is made that the YARA platform is release-ready.**
