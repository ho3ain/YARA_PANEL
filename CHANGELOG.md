# Changelog — salamat_panel

No semantic versioning discipline; the manifest version is recorded verbatim.

## Unreleased — build/dev-server correctness (2026-09-17)

### Fixed
- `npm run build` could never succeed through the documented flow: the
  fail-closed gate (`scripts/verify-build-env.js`) runs BEFORE react-scripts, so
  it only saw the shell environment while its own error told the user to set
  `REACT_APP_API_URL` in `.env.local`. The gate now resolves the variable
  through the new `scripts/env-files.js`, which mirrors CRA's file order and
  precedence (process env wins; then `.env.<NODE_ENV>.local`, `.env.local`,
  `.env.<NODE_ENV>`, `.env`; `.env.local` skipped under `NODE_ENV=test`).
  No refusal was relaxed: missing variable and localhost origins still exit 1,
  and the gate still prints only WHICH FILE supplied the value, never the value.
- 8 ESLint errors (`testing-library/no-node-access`) in
  `AdminTaxonomyPage.test.jsx`: the four `.closest("tr")` lookups became
  `getByRole("row", { name: … })`. Same strictness (throws on 0 or >1 matches),
  no assertion removed or weakened. `npm run lint` is now 0 errors / 0 warnings.

### Changed
- The dev server runs on **3001** (3000 is the backend's port): `npm start` is
  now `node scripts/start.js`, which defaults `PORT` to 3001 in node before
  spawning `react-scripts start`. An inline `PORT=3001 …` prefix was rejected
  because it is POSIX-only and would silently come up on 3000 under `cmd.exe`.
  An explicit `PORT` in the environment still wins; the launcher warns (and
  still starts) when no `REACT_APP_API_URL` can be discovered.
- `browser/playwright.config.js` default `baseURL` → `http://127.0.0.1:3001`
  (`E2E_PANEL_URL` still overrides).
- `README.md` replaced the stock Create React App text with the real workflow:
  ports, `.env.local` setup, every script, the fail-closed build gate, the E2E
  contract, the repository invariants and the known build warning.
- `.env.example` documents the 3001 default and `ALLOW_LOCAL_API_URL`.

### Added
- `src/__repoChecks__/importsAndRoutes.test.js` — every relative import in
  `src`/`browser`/`scripts` resolves to a real file with EXACT on-disk casing,
  the router imports the admin pages only from the canonical `pages/Admin` tree,
  every sidebar path has a matching `<Route>`, every hard-coded navigation
  target matches a declared route, and no route element references an undefined
  component. Verified to fail when a lowercase `pages/admin/` import is
  reintroduced.
- `src/__repoChecks__/buildEnvGate.test.js` — 11 tests pinning both directions
  of the gate (fails closed; accepts `.env.local`; shell wins; never echoes the
  origin) plus the loader's parsing/precedence/expansion rules.

### Known issue (documented, not silenced)
- `stylis-plugin-rtl@2.1.1` — the current latest — publishes
  `dist/stylis-rtl.js.map` with `sources: ["../src/stylis-rtl.ts"]` and no
  `sourcesContent`, and `src/` is not in the tarball, so webpack's
  source-map-loader warns "Failed to parse source map … ENOENT" on every build
  and dev compile. Cosmetic: exit code 0, bundle unaffected. The plugin is what
  mirrors MUI styles for `direction: rtl`, so it stays; `GENERATE_SOURCEMAP=false`
  would hide the warning only by discarding this panel's own production source
  maps, which is a worse trade. Explained in README and at the point of use in
  `src/app/DesignSystemProvider.jsx`.

### Verified
- 47 suites / 313 tests pass (was 45 / 296; +2 suites, +17 tests, none removed).
- `npm run lint`: 0 errors, 0 warnings.
- `npm run build`: exit 0 both with a shell-provided origin and with the origin
  only in `.env.local`.
- Dev server observed listening on 0.0.0.0:3001, serving `lang="fa"` /
  «پنل عملیات سلامت»; nothing listening on 3000.

## 0.1.0 — Phase 12 (2026-09)

### Added
- OPS-124: diagnostics layer (`src/api/diagnostics.js`) — API 5xx/network
  failures, render crashes and global errors become structured events
  carrying the backend X-Request-Id; bounded local buffer, no fake endpoint.
- OPS-123: Help page (`/help`, every workspace sidebar) with real resources
  only (API Swagger on the configured origin, real operator doc paths,
  deployed version — no placeholders, no invented contacts).

### Changed
- OPS-122: production build FAILS CLOSED without `REACT_APP_API_URL`
  (`scripts/verify-build-env.js`); localhost origins rejected unless
  `ALLOW_LOCAL_API_URL=true`; CI proves the gate then builds with an
  explicit origin.

## Phases 1–11 (2026) — cumulative highlights
- Four permission-aware workspaces (support / pharmacy / doctor / admin) in
  Persian RTL with MUI; typed API client with single-flight token refresh;
  React Query everywhere (no useEffect fetching); server pagination; audit
  center with masked payloads; content studio (articles/segments/journeys/
  campaigns/taxonomy); admin users/verifications/organizations; refills and
  prescription flows with truthful server states; Phase 11 browser smoke
  suite (Playwright, real stack).
