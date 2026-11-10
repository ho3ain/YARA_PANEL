# Owner-managed public professional profile

DoctorProfilePage and pharmacist UserProfilePage now compose
`components/professionals/ProfessionalPublicEditor.jsx` after canonical identity
exists. Doctor first-save 404 renders a real identity form; pharmacist first-save
requires a license, matching the existing database constraint.

All presentation calls use registered `ENDPOINTS.professionalPublic`, `request`
and the configured authenticated client. The matching backend OpenAPI snapshot
is committed under `openapi/`. No custom hostname, target-user selector, public
phone/email export, verification override or fake media save is used.

Owner image selection sends actual multipart File bytes and current revision in
If-Match. The browser sets the multipart boundary. Replacing/removing an image
preserves unsaved text; stale responses require an explicit reload instead of
silently adopting a version that could overwrite another tab. Images save
immediately; text/publication save explicitly. A preview is not publication.

Publication is opt-in, publicly readable even without login, and requires a
currently verified identity. Private contacts/documents never enter the form's
save payload or public projection. Platform identity verification is not CV claim
verification. Editing canonical identity refreshes publication eligibility and
requires identity review again; names/license remain separate from CV inputs.

Deploy backend migration 1799900002008 first. API 404 shows a completion prompt;
other read errors expose retry rather than an empty form or synthetic success.
The complete Persian role-data audit and UX decisions are in the app repository:
`docs/ui-ux/PUBLIC-PROFESSIONAL-PROFILES-2026-11-09-FA.md`.

Tests: ProfessionalPublicEditor.test.jsx, professionalPublicApi.test.js,
existing doctor/pharmacist page suites and the central API contract test.

Final validation: 65 suites / 549 tests passed; production Vite build passed.
Targeted ESLint for the new editor/API and integrated profile pages passed with
zero lint warnings. Backend/PANEL OpenAPI snapshots match byte for byte.
