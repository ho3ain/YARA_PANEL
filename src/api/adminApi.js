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
 * OPS-031 — Admin users list. 1-based page/limit; bounded q search over
 * email/phone; role/status/date filters. email/phone are masked by the
 * SERVER unless the session holds users.pii.read — the panel never unmasks.
 * `params`: { page, limit, q?, role?, status?, created_from?, created_to? }.
 */
export const listAdminUsers = (params = {}) =>
  request(ENDPOINTS.admin.usersList, { params });
