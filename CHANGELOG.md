# Changelog — salamat_panel

No semantic versioning discipline; the manifest version is recorded verbatim.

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
