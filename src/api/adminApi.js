import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-030 — Admin Overview. Aggregate, non-PII operational counts; the
 * backend computes every number from real tables (no cache, no fabricated
 * values). `params`: { from?, to? } — inclusive ISO-8601 timestamps.
 */
export const getAdminOverview = (params = {}) =>
  request(ENDPOINTS.admin.overview, { params });
