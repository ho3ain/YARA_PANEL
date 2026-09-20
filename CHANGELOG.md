# Changelog — salamat_panel

No semantic versioning discipline; the manifest version is recorded verbatim.

## Unreleased — Pharmacy Phase 3: staff + pharmacy profile + user profile truth (2026-09-20)

Phase 3 audited the three existing surfaces and removed every fake or
mis-scoped behavior. Zero invented capability: anything the backend does
not support is announced honestly instead of rendered as a dead input.

### Fixed (broken/fake before)
- **Pharmacy profile scope (P0-class)**: the page read row #1 of the OPEN
  search list `GET /pharmacy` — a global list whose first row could be
  ANOTHER organization's pharmacy (cross-org display + doomed PATCHes).
  Now the current pharmacy comes from the new SERVER-DERIVED
  `GET /pharmacy/me` (`useMyPharmacy`; 404 → real creation form).
- **User profile fake saves**: the old page submitted `phone_number`,
  `national_code` and `postal_code` — fields no DTO has; the backend
  whitelist silently STRIPPED them and the UI claimed success. The page is
  rebuilt: نام/نام خانوادگی edit through the real
  `PATCH /pharmacist/profile/me`, email/phone render read-only from the
  server projection, and national id / avatar / password change are listed
  as honest NOT_AVAILABLE (no inputs, no fake URLs, no parallel storage).
- **Staff error mapping**: the inline switch read
  `err.response.data.error_code`, but the API client rejects with the
  NORMALIZED envelope `{code,status,...}` — every real 400/409 fell through
  to the generic message. A central mapper (`src/utils/staffProfileErrors.js`,
  same architecture as `connectionErrors`) now maps every known backend
  code to the exact Persian message («ایمیل معتبر نیست.», «برای این ایمیل یک
  دعوت در انتظار وجود دارد.», «این دعوت دیگر در انتظار نیست (مصرف یا لغو
  شده است).», «این شماره پروانه قبلاً ثبت شده است.» …) — raw server strings
  are never rendered.
- **Dead postal_code input** on the pharmacy profile removed (no column in
  `pharmacy.pharmacies`); location (latitude/longitude — real columns + DTO
  bounds) is wired instead, and branch creation rides the real
  `POST /pharmacy/branch` with the server-derived pharmacy_id.

### Added
- «افزودن عضو» / «تعلیق عضو» / «فعال‌سازی عضو» CTAs per PHR-013, roster rows
  with server-provided display name + email, «دعوت ارسال شد.» success
  feedback, and «در حال ذخیره…» save states with double-submit protection
  (EditableField upgrade — a failed save keeps the field open, never a fake
  success).
- Pharmacy creation form (no-pharmacy state) and duplicate-license 409
  mapping on every license surface; PHA-003 403 → owner-only messages.
- Staff mutations invalidate the roster on SETTLED — after a 409 the UI
  shows the fresh server state (§24).
- Tests: `UserProfilePage.test.jsx` (new, 7), PharmacyProfilePage (17),
  PharmacyStaffPage (9) — 59 suites / 443 tests green.

## Unreleased — Pharmacy Phase 2: prescription list/detail/create + refill queue truth (2026-09-20)

The three prescription surfaces (list, detail, create) were rebuilt on the
REAL backend contract, and the refill queue — already OPS-071-compliant —
gained the Phase-2 display enrichment. Zero fake capability: every deleted
affordance was one the backend never supported.

### Fixed (broken/fake before)
- **Create Prescription** (`src/pages/PrescriptionCreate/PrescriptionCreatePage.jsx`,
  rewrite): the old page had a free-text «Patient ID» UUID field (PII-space
  violation), sent a camelCase payload the DTO whitelist stripped (every
  submit was a guaranteed 400), had no `prescription_date`, navigated to a
  route that did not exist, and silently swallowed interaction-check
  failures. Now: patients come ONLY from ACTIVE connections
  (`GET /pharmacy/connections`, safe `patient_ref` labels), the payload is
  the real snake_case DTO with a client-generated `idempotency_key`,
  field-level Persian validation (empty submit never reaches the API), the
  domain duplicate-medication rule is enforced up front (backend refuses
  duplicates with 400), schedule fields are limited to the PERSISTED columns
  (dosage/quantity/duration/instructions — the dead DTO-only fields
  frequency_per_day/suggested_times are not offered), `PATIENT_NOT_CONNECTABLE`
  404 maps to the patient field + connections refresh, and the submit button
  is disabled in flight.
- **Interaction check truthfulness (P0, TRUTH-005)**
  (`src/components/medications/DrugInteractionAlert.jsx`, rewrite): real
  states — checking / REAL severities (خفیف/متوسط/شدید for LOW/MODERATE/HIGH)
  / «تداخلی شناسایی نشد (بر پایهٔ داروهای فعال ثبت‌شدهٔ بیمار)» only on a
  successful empty result / «بررسی تداخل در دسترس نیست» on failure (never a
  disguised "no interaction"), plus an honest "select a patient first" hint.
  Backed by the new connection-gated `GET /pharmacy/medication-interactions`
  (the same engine the Patient App uses).
- **MedicationSelector**: search now sends the REAL `q` catalog parameter
  (the old `search` key was silently dropped server-side — every "search"
  returned the same unfiltered page), emits `medication_id` identity (the old
  `medication.id` never existed), Persian labels, race-safe debounce, and an
  honest failure state.
- **Prescription detail** (`src/pages/Prescriptions/PrescriptionDetailsPage.jsx`,
  rewrite): called the PATIENT endpoint (`/patient/prescriptions/{id}`) which
  always failed for pharmacists; now uses the scoped
  `GET /pharmacist/prescriptions/{id}` (404 = honest not-found/no-access,
  transport errors keep retry). Removed the Approve/Reject/Confirm buttons
  that called REFILL APIs with a prescription id (§13: prescriptions have no
  approve/reject — those live on the refill queue). Removed the status-history
  timeline (no such data in the contract — a fabricated section).
- **Prescription list**: rows now render the Phase-2 safe projection —
  `patient_ref` (opaque connection identity), real medication-name summary
  («…و N قلم دیگر»), fa-IR dates; the status filter carries ONLY the 7 real
  DB statuses (removed invented APPROVED/CONFIRMED/DISPENSED options that
  could never match a row); the search label is honest («کد نسخه یا یادداشت» —
  there is no patient-name search on this contract); list-row approve/reject/
  confirm icon buttons removed; navigation fixed to the real
  `/pharmacy/prescriptions/:id` route (the legacy redirect could not
  interpolate `:id` and fetched the literal string).
- Deleted dead components that encoded fake capabilities:
  `PrescriptionActions`, `PrescriptionActionButtons`, `PrescriptionInfoCard`,
  `PrescriptionMedicationsTable`, `PrescriptionStatusTimeline` (all read
  camelCase fields that exist in no contract).

### Added
- `src/utils/prescriptionStatus.js` — the ONE status vocabulary
  (PENDING/ACCEPTED/REJECTED/CONVERTED/CANCELLED/EXPIRED/FILLED, DB CHECK
  pinned) with Persian labels; unknown values render raw, never fabricated.
  `partially_filled` (mission text) does NOT exist in the DB and is not
  rendered anywhere.
- Hooks: `usePharmacistPrescriptionDetail` (retry:false — a 404 is an
  answer), `useCreatePrescriptionMutation` (invalidates list + dashboard),
  `useMedicationInteractionCheck` (fires only with patient+medication).
- Endpoints registry: `prescriptions.pharmacistDetail`,
  `pharmacy.interactionCheck`; `prescriptionApi.getPharmacistPrescription`,
  `medicationApi.checkPatientMedicationInteraction`.
- Refill queue Phase-2 enrichment: rows show `patient_ref`, resolved
  `medication_name`, and the persisted reject reason verbatim («دلیل رد: …»);
  action buttons disable while a lifecycle mutation is in flight
  (double-click protection); status badges are Persian. All existing OPS-071
  pins (state machine, 409 handling, mandatory reason) untouched.
- OpenAPI snapshot refreshed from the backend (V1.4.0).
- Tests: +27 (create page 11, detail page 6, refill enrichment 4,
  medication selector 4, list vocabulary/projection 2) — total 423 in 58
  suites, all green.

## Unreleased — Pharmacy Phase 1: patient↔pharmacy connection + operational dashboard (2026-09-20)

The pharmacy workspace dashboard became a real operational surface and the
patient↔pharmacy connection got a pharmacy-side page — on ONE shared backend
contract with the Patient App, zero fake capability, zero patient PII.

### Added
- `src/pages/PharmacyConnections/PharmacyConnectionsPage.jsx` + route
  `/pharmacy/connections` + sidebar entry «اتصال بیماران»: validate the
  patient-generated 6-digit code (shared `GET /connection-requests/lookup`,
  rate-limited server-side 5/min), then accept/reject the pending request
  (`POST /connection-requests/{id}/accept|reject`), plus the pharmacy-scoped
  connection list (`GET /pharmacy/connections`). The panel NEVER mints codes
  (patient-side capability) and offers NO fake revoke (revocation belongs to
  the patient — server-enforced).
- `src/api/connectionApi.js` + endpoints registry entries + hooks
  (`usePharmacyConnections`, `useConnectionLookupMutation`,
  `useConnectionDecisionMutation` — authoritative refetch after decisions,
  lookup is a mutation on purpose so it can never auto-replay).
- `src/utils/connectionErrors.js` — central mapping for connection failures
  (invalid 404 / expired-consumed 410 / rate-limited 429 / duplicate-or-
  membership 403 / 5xx / network) with Persian labels for the server-enforced
  permission vocabulary (`view_prescriptions`, `manage_refills`). Raw backend
  strings never render; correlation ids thread through.
- Dashboard (`PharmacistDashboard.jsx`, OPS-070 v2): header with the REAL
  pharmacy name + server `generated_at` + refresh; ACTION CENTER (real
  pending/approved refill counts → refill queue); prescription KPIs
  (today/this week/total + the DB-pinned status distribution — no invented
  statuses); REFILL CENTER (5 most recent actionable requests as safe
  projections: opaque `بیمار ••••ref`, no PII); MEDICATION USAGE (simple
  top-5 real aggregation with distinct `ok`/`empty`/`insufficient_data`
  states); QUICK ACTIONS (4 real routes). fa-IR digits throughout.
- OpenAPI snapshot refreshed from the backend (contract test green).
- Tests: dashboard 6 → 14, new PharmacyConnectionsPage suite (12), new
  connectionErrors suite (10). Full panel suite 53/366 → **55 suites / 396
  tests green**; lint 0/0; production build exit 0.

### Removed (product boundary — the pharmacy panel is not a CRM)
- Dashboard customers card (total/new-in-range) and inventory low-stock card —
  the backend projection dropped `customers`/`inventory`/`days` accordingly.
  The customers PAGE (`/pharmacy/customers`, PHR-012) and its PII gate are
  untouched; only the dashboard metrics moved out.

## Unreleased — production-grade Login & Register (2026-09-20)

The two public doors became a real authentication experience — on the EXISTING contract,
with zero API/role/token-strategy change and zero fake capability.

### Added
- `src/utils/authErrors.js` — the ONE central mapping for login/register failures:
  envelope code/status → Persian message. `AUTH.INVALID_CREDENTIALS` → one secure generic
  message (no account-existence oracle), `AUTH.ACCOUNT_SUSPENDED` → suspension message,
  `AUTH.DUPLICATE_ACCOUNT` → combined email/phone message, `AUTH.*` validation codes →
  field-level messages, 429 / 5xx / network each their own honest message. Raw backend
  strings are never rendered unchecked.
- Login: client-side mirror of `LoginDto` (empty/format email, empty/short password),
  per-field errors, show/hide password, `autocomplete` (`email` / `current-password`),
  `aria-invalid`, `role=alert`, duplicate-submit guard.
- Register: confirm-password field («رمزهای عبور یکسان نیستند.»), LIVE checklist of the
  five `RegisterDto` password rules and ONLY those five, deterministic strength meter
  (ضعیف/متوسط/خوب/قوی — «قوی» means 5/5 backend rules, nothing more), submit locked until
  the form mirrors every backend rule, phone helper with the recommended E.164 shape.
- Tests: LoginForm 5 → 10, new RegisterForm suite (7), new authErrors suite (10),
  new passwordStrength suite (4). Full panel suite 50/340 → **53 suites / 366 tests green**.

### Changed
- `src/utils/passwordStrength.js` — refactored around `PASSWORD_RULES` (the exact
  RegisterDto rules as single source of truth); `validatePassword` keeps its old shape.
  «Strong» now requires 5/5 rules (was 4/5) so the UI never overclaims.
- Backend (salamat_backend): login/register refusals now carry stable `error_code`s
  (`AUTH.INVALID_CREDENTIALS`, `AUTH.ACCOUNT_SUSPENDED`, `AUTH.DUPLICATE_ACCOUNT`) next to
  their UNCHANGED messages and HTTP statuses — clients switch on codes, not text.

### Preserved
- Token strategy, refresh flow, AuthContext, role-based redirect (`navigate("/")` →
  HomeRedirect), register → auto-login → dialog → `/user-profile`, OPS-072 no-license rule,
  every endpoint and DTO. No route, permission or unrelated page touched.

### Documented, not faked
- The backend has NO forgot-password/reset endpoint, so the login door shows no reset link
  and no fake flow. Capability missing; documented instead of simulated.

## Unreleased — build recovery: five real defects found by running the panel (2026-09-17)

The reported nine `Module not found: ../pages/Admin/…` errors do not exist at HEAD (all nine files
are committed and resolve; the symptom is a case-insensitive checkout losing files that commit
`3fff3b0` deleted under the duplicate lowercase spelling). Running the panel for real against a real
backend, PostgreSQL and a headless browser then exposed five defects no build could show:

### Fixed
- **Every admin filter was silently discarded (P1).** All nine `adminApi.js` functions passed their
  parameters through `request()`'s `params` option, which only substitutes `{placeholder}` path
  segments — their paths have none, so nothing reached the wire. `GET /admin/analytics/summary` lost
  the REQUIRED `workspace` and the server answered 400 `ANALYTICS.WORKSPACE_NOT_ALLOWED` on every
  load; the users/audit/organizations/pharmacies/doctors/verifications lists ignored search, filters
  and pagination; the audit CSV export exported an UNFILTERED set while the UI showed a filtered one.
  They now send `query`, exactly as `openapi/openapi-v1.yaml` declares (`in: query`).
- **The Admin Notifications page could never load (P1).** `notificationAdminApi.js` referenced
  `ENDPOINTS.notificationChannelStatus`, but the entry lives in the `contentAdmin` group, so the
  endpoint was `undefined` and `buildPath()` threw inside the React Query `queryFn`: the page showed
  its error alert forever. Its unit test mocks the whole API module, which is why nothing caught it.
- **Three of four roles landed on «۴۰۳ دسترسی مجاز نیست» after a successful login (P1).** `LoginForm`
  hard-coded `navigate("/dashboard")`, a legacy alias that always redirects to `/pharmacy`, so admin,
  support and doctor were dropped into the pharmacy workspace's role gate (only a pharmacist arrived
  anywhere useful). It now navigates to `/`, i.e. the router's `HomeRedirect` →
  `defaultWorkspacePath(user.role)` — the same single source of truth the guards use. Verified live
  for all four roles.
- **The two public doors were untranslated template copy (P2).** "Welcome Back", "Access your
  pharmacist dashboard…", "Sign in to your account", "Email", "Password", "Login", "Create Account",
  "Registration Successful 🎉" — in a Persian-first RTL panel, and misdescribing the product. Now
  Persian, with the panel described truthfully (four staff workspaces). `browser/helpers.js` selects
  the real labels; the E2E suite was re-run green afterwards.
- **Breadcrumbs echoed raw URL fragments (P3).** Only nine segments were labelled, so
  `/admin/analytics` rendered "analytics", `/admin/notifications` "notifications" and
  `/admin/users/<uuid>` the bare UUID. Every static route segment now has a Persian label,
  `/admin/support` is distinguished from the `/support` workspace, and identifier segments render
  «جزئیات».

### Added
- `src/api/__tests__/adminApiWire.test.js` — asserts the serialized URI at the axios adapter
  boundary, so a config object axios would drop cannot pass; includes the old shape as a documented
  counter-example.
- `src/__repoChecks__/apiQueryParams.test.js` — resolves every `ENDPOINTS` reference in `src` and
  fails when a call site could drop parameters (mutation-tested: both defects make it fail with
  `file:line`).
- `src/components/auth/LoginForm.test.jsx` — role-aware landing, real endpoint call, tokens stored
  from the server response, the server's own refusal surfaced, Persian-first labels.
- Breadcrumb tests in `OperationsShell.test.jsx` and a full-route-coverage check in
  `importsAndRoutes.test.js`.
- `docs/release/PANEL-BUILD-RECOVERY-REPORT.md` — the full recovery report with evidence.

### Verified
- 50 suites / 340 tests pass (was 47 / 314; none removed, skipped or weakened), lint 0 errors and
  0 warnings, production build exit 0 with 0 webpack errors, and the repository's own Playwright
  suite 4/4 against a real backend + PostgreSQL.
- 24 route visits in a real browser against the production bundle: 0 blank screens, 0 runtime errors,
  0 chunk/import failures, 3 role gates rendered as designed.
- No route, page or backend file was removed; authorization, RTL and API contracts unchanged.
- Deferred and documented: the `stylis-plugin-rtl@2.1.1` source-map warning (upstream packaging
  defect, latest release, cosmetic) and `/support/faq` receiving a server 403 for the support role
  (locked content reader roles exclude `support` — a product decision, not a code fix).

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
