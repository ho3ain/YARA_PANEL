# YARA Operations Panel (`salamat_panel`)

The operations front-end of the YARA platform: four permission-aware workspaces
(مدیریت پلتفرم / پشتیبانی / داروخانه / پزشک) in Persian-first RTL, built with
React 18, Vite 7, MUI 5 (+ emotion with MUI's
`@mui/stylis-plugin-rtl` pipeline), Tailwind, React Query and react-router 7.

Everything in this panel talks to the real `salamat_backend` HTTP API. There is
no mock server, no fixture JSON and no invented contract: when data is missing
the UI renders a truthful empty state, and when a request fails it renders a
truthful error state.

## Ports

| Service | Port |
| --- | --- |
| `salamat_backend` API | `3000` |
| **this panel (dev server)** | **`3001`** |

`npm start` runs `scripts/start.js`, which defaults `PORT` to `3001` (an explicit
`PORT` in your environment still wins). It is a node launcher rather than an
inline `PORT=3001 …` prefix because that prefix is POSIX-only and would silently
come up on 3000 — the backend's port — on Windows.

## Getting started

```bash
npm ci                                  # install exactly what package-lock.json pins
cp .env.example .env.local              # then edit it
# .env.local:
#   VITE_API_URL=http://localhost:3000          ← the backend origin, no /api prefix
npm start                               # → http://localhost:3001
```

`VITE_API_URL` is mandatory. `src/api/client.js` throws at startup without
it (Persian message, pointing at `.env.example`) — the panel deliberately does
not fall back to a hard-coded backend URL. The former CRA name
`REACT_APP_API_URL` is still accepted as a migration alias when
`VITE_API_URL` is absent. Never commit real `.env*` files; only
`.env.example` should be tracked.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` / `npm run dev` | Vite dev server on **3001** (`scripts/start.js` → Vite) |
| `npm run preview` | Preview the production bundle on **3001** |
| `npm test` | Standalone Jest + React Testing Library in watch mode |
| `npm run test:ci` | The same suite, single run (`--watchAll=false`) — the CI gate |
| `npm run lint` | `eslint src --ext .js,.jsx` — must be clean (0 errors) |
| `npm run build` | `scripts/verify-build-env.js` gate, then `vite build` into the established `build/` directory |
| `npm run verify:build-env` | Run only the build-env gate |
| `npm run test:browser` | Playwright smoke flows against a **real** backend + PostgreSQL |

### The production build fails closed

`npm run build` refuses to emit a bundle unless `VITE_API_URL` is set (or the
legacy `REACT_APP_API_URL` alias is supplied), and refuses a
`localhost`/`127.0.0.1` origin unless `ALLOW_LOCAL_API_URL=true` is set
explicitly (OPS-122.2). The gate resolves the variable the same way Vite does —
process environment first, then `.env.<NODE_ENV>.local`, `.env.local` (except
the repository's hermetic test-mode gate path), `.env.<NODE_ENV>`, `.env` (see
`scripts/env-files.js`) — so the documented `.env.local` flow works, and it
prints only *which file* supplied the value, never the value.

```bash
VITE_API_URL=https://api.example.com npm run build           # shell env
# or put VITE_API_URL in .env.local and just run:
npm run build
```

### Browser (E2E) suite

`npm run test:browser` drives this repo's dev server (on 3001) against a real
backend on real PostgreSQL and Redis; `browser/global-setup.js` seeds
deterministic actors and `global-teardown.js` removes exactly that run's rows.
No MSW, no route interception: if the backend is not up, the suite fails — that
is the contract. Override the target with `E2E_PANEL_URL` / `E2E_API_URL`.

## Repository invariants (`src/__repoChecks__/`)

Guards that pin structural properties of the repo itself, run by the normal test
suite:

* `pathCasing.test.js` — no two tracked paths differ only by letter case (this
  repo once tracked `src/pages/Admin/` **and** `src/pages/admin/`, which builds
  on Linux and breaks on macOS/Windows); nothing imports the removed lowercase
  path; every `pages/Admin*` import in the router resolves to a real file.
* `importsAndRoutes.test.js` — every relative import in `src`, `browser` and
  `scripts` resolves to a real file with exact casing; every sidebar path has a
  matching `<Route>`; every hard-coded navigation target matches a declared
  route; no route element references an undefined component.
* `buildEnvGate.test.js` — the build gate still fails closed (missing variable,
  localhost origin) *and* accepts a value supplied via `.env.local`.

## RTL build note

The panel uses MUI-maintained `@mui/stylis-plugin-rtl` with Stylis 4 in
`src/app/DesignSystemProvider.jsx`. This replaced the unmaintained
`stylis-plugin-rtl@2.1.1`, whose published source map referenced a TypeScript
source file missing from its tarball and made every production build warn
without affecting the bundle. Production source maps remain enabled.

## Layout

```
src/
  app/            DesignSystemProvider (RTL emotion cache), bootstrap, providers
  api/            the one axios client, endpoint modules, React Query hooks, diagnostics
  auth/           access model: WORKSPACES, role → default workspace, permissions
  components/     layout (Sidebar/Topbar/ErrorBoundary) + domain components
  context/        AuthContext
  layouts/        OperationsShell (the four-workspace chrome)
  pages/          Admin/ Dashboard/ Prescriptions/ Refill/ Pharmacy*/ UserProfile/
                  doctor/ support/ workspace/ Login/ Register/ Errors/ Help/
  router/         index.jsx (49 routes) + guards.jsx (RequireAuth/Role/Permission)
  __repoChecks__/ structural invariants (above)
browser/          Playwright smoke flows + real-stack seeding
openapi/          openapi-v1.yaml — the contract snapshot this panel is built against
scripts/          build-env gate, env-file loader, dev-server launcher
```
