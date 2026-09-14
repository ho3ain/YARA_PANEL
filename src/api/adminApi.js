import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-030 — Admin Overview. Aggregate, non-PII operational counts; the
 * backend computes every number from real tables (no cache, no fabricated
 * values). `params`: { from?, to? } — inclusive ISO-8601 timestamps.
 */
export const getAdminOverview = (params = {}) =>
  request(ENDPOINTS.admin.overview, { params });

/**
 * OPS-102 — per-workspace operations analytics. `params`:
 * { workspace, from?, to? } — the backend answers with by_status (real
 * status/kind values only) + a dense UTC-day trend. The panel renders the
 * numbers exactly as returned; it never recomputes or invents a metric.
 */
export const getAdminAnalyticsSummary = (params) =>
  request(ENDPOINTS.admin.analyticsSummary, { params });

/**
 * OPS-031 — Admin users list. 1-based page/limit; bounded q search over
 * email/phone; role/status/date filters. email/phone are masked by the
 * SERVER unless the session holds users.pii.read — the panel never unmasks.
 * `params`: { page, limit, q?, role?, status?, created_from?, created_to? }.
 */
export const listAdminUsers = (params = {}) =>
  request(ENDPOINTS.admin.usersList, { params });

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
  request(ENDPOINTS.admin.auditList, { params });

/** OPS-033 — throttled CSV export (audit.export; 429 ⇒ AUDIT_EXPORT_THROTTLED). */
export const exportAdminAudit = (params = {}) =>
  request(ENDPOINTS.admin.auditExport, { params });

/** OPS-034 — organization roster (orgs.read; paged + filtered server-side). */
export const listAdminOrganizations = (params = {}) =>
  request(ENDPOINTS.admin.orgList, { params });

/** OPS-034 — pharmacies roster with REAL branch/refill counts (orgs.read). */
export const listAdminPharmacies = (params = {}) =>
  request(ENDPOINTS.admin.pharmacyList, { params });

/** OPS-034 — doctors roster, work data only (orgs.read). */
export const listAdminDoctors = (params = {}) =>
  request(ENDPOINTS.admin.doctorList, { params });

/** OPS-034 — verification queue behind the dashboard alert (org.verify). */
export const getAdminVerificationQueue = (params = {}) =>
  request(ENDPOINTS.admin.verificationQueue, { params });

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
