import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * WIRE INVARIANT (see src/__repoChecks__/apiQueryParams.test.js):
 * `request()`'s `params` option ONLY substitutes `{placeholder}` segments of the
 * endpoint path — keys it cannot place are dropped without a word. Every admin
 * endpoint below has a placeholder-free path and declares its filters as
 * OpenAPI `in: query` parameters (openapi/openapi-v1.yaml, the same snapshot the
 * backend gates with `openapi:check`), so they must travel in `query`.
 * Passing them as `params` sent e.g. GET /admin/analytics/summary with no
 * `workspace` at all → HTTP 400 ANALYTICS.WORKSPACE_NOT_ALLOWED, and made every
 * admin list/export ignore its own filters and pagination.
 */

/**
 * OPS-030 — Admin Overview. Aggregate, non-PII operational counts; the
 * backend computes every number from real tables (no cache, no fabricated
 * values). `params`: { from?, to? } — inclusive ISO-8601 timestamps.
 */
export const getAdminOverview = (params = {}) =>
  request(ENDPOINTS.admin.overview, { query: params });

/**
 * DASHBOARD UPGRADE — GET /admin/overview/trend. Six REAL daily series
 * (user_registrations, prescriptions, refills, support_tickets,
 * content_interactions, connections), each one server-side GROUP BY bucketed
 * by UTC day and completed to a dense series (a 0 day = a day with zero
 * events). The panel renders the days exactly as returned — it never
 * recomputes, invents or samples a point. `params`: { from?, to? } — the
 * same inclusive ISO-8601 semantics as the overview.
 */
export const getAdminOverviewTrend = (params = {}) =>
  request(ENDPOINTS.admin.overviewTrend, { query: params });

/**
 * DASHBOARD UPGRADE — GET /admin/overview/health. Measured checks only
 * (API self-report, live database SELECT 1, Redis PING when the deployment
 * configures REDIS_HOST — otherwise an honest NOT_AVAILABLE —, BullMQ job
 * counts for the registered queues, real notification-attempt aggregates of
 * the last 24h). The panel renders the statuses as returned; it NEVER
 * guesses health from the frontend side.
 */
export const getAdminOverviewHealth = () =>
  request(ENDPOINTS.admin.overviewHealth);

/**
 * OPS-102 — per-workspace operations analytics. `params`:
 * { workspace, from?, to? } — the backend answers with by_status (real
 * status/kind values only) + a dense UTC-day trend. The panel renders the
 * numbers exactly as returned; it never recomputes or invents a metric.
 */
export const getAdminAnalyticsSummary = (params) =>
  request(ENDPOINTS.admin.analyticsSummary, { query: params });

/**
 * OPS-031 — Admin users list. 1-based page/limit; bounded q search over
 * email/phone; role/status/date filters. email/phone are masked by the
 * SERVER unless the session holds users.pii.read — the panel never unmasks.
 * `params`: { page, limit, q?, role?, status?, created_from?, created_to? }.
 */
export const listAdminUsers = (params = {}) =>
  request(ENDPOINTS.admin.usersList, { query: params });

/**
 * SUPER-ADMIN FOUNDATION §9 — provision a staff account (admin/support/
 * pharmacist/doctor ONLY; super_admin is not staff-assignable — it exists
 * solely through the audited seed bootstrap). The backend creates the account
 * with must_change_password=true and sends the real invite mail; the response
 * carries the truthful invite_mail state.
 */
export const createStaffUser = (dto) =>
  request(ENDPOINTS.admin.userCreate, { data: dto });

/** §10 — role change (self-lockout + last-admin/last-super-admin guarded, audited). */
export const updateUserRole = (userId, role) =>
  request(ENDPOINTS.admin.userRole, { params: { user_id: userId }, data: { role } });

/** §11 — suspend/activate (server-side enforcement; suspended ⇒ login refused). */
export const setUserStatus = (userId, status, reason) =>
  request(ENDPOINTS.admin.userStatus, {
    params: { user_id: userId },
    data: reason ? { status, reason } : { status },
  });

/** Secure reset. The response never contains the token. accepted is not inbox delivery. */
export const requestUserPasswordReset = (userId) =>
  request(ENDPOINTS.admin.userPasswordReset, { params: { user_id: userId } });

/** One-time temporary password. The plaintext exists only in this response. */
export const issueTemporaryPassword = (userId) =>
  request(ENDPOINTS.admin.userTemporaryPassword, { params: { user_id: userId } });

/** OPS-032 — Admin User 360: identity/account/profile facts (users.read). */
export const getAdminUser = (userId) =>
  request(ENDPOINTS.admin.userDetail, { params: { user_id: userId } });

/**
 * OPS-032 — the health section. The SERVER decides visibility: callers must
 * pass access_reason (400 without it) and the locked health policy decides
 * (403 HEALTH_ACCESS_DENIED with a reason_code otherwise — no admin bypass).
 */
export const getAdminUserHealth = (userId, accessReason) =>
  request(ENDPOINTS.admin.userHealth, {
    params: { user_id: userId },
    query: { access_reason: accessReason },
  });

/** OPS-033 — Audit Center: real audit rows, server-side filters/pagination. */
export const listAdminAudit = (params = {}) =>
  request(ENDPOINTS.admin.auditList, { query: params });

/** OPS-033 — throttled CSV export (audit.export; 429 ⇒ AUDIT_EXPORT_THROTTLED). */
export const exportAdminAudit = (params = {}) =>
  request(ENDPOINTS.admin.auditExport, { query: params });

/** OPS-034 — organization roster (orgs.read; paged + filtered server-side). */
export const listAdminOrganizations = (params = {}) =>
  request(ENDPOINTS.admin.orgList, { query: params });

/** OPS-034 — pharmacies roster with REAL branch/refill counts (orgs.read). */
export const listAdminPharmacies = (params = {}) =>
  request(ENDPOINTS.admin.pharmacyList, { query: params });

/** OPS-034 — doctors roster, work data only (orgs.read). */
export const listAdminDoctors = (params = {}) =>
  request(ENDPOINTS.admin.doctorList, { query: params });

/** OPS-034 — verification queue behind the dashboard alert (org.verify). */
export const getAdminVerificationQueue = (params = {}) =>
  request(ENDPOINTS.admin.verificationQueue, { query: params });

/**
 * OPS-034 — approve/reject a PENDING verification case (org.verify).
 * decision: 'APPROVED' | 'REJECTED'; rejection REQUIRES a written note
 * (the backend validates it — the panel does not fake that rule).
 */
export const decideAdminVerification = (entityType, entityId, decision, note) =>
  request(
    decision === "APPROVED"
      ? ENDPOINTS.admin.verificationApprove
      : ENDPOINTS.admin.verificationReject,
    { params: { entity_type: entityType, entity_id: entityId }, data: { note } },
  );
