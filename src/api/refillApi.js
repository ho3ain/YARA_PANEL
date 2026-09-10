import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /pharmacist/refills — {page, limit}; the status tab uses the detect/queue flow. */
export const getRefillRequests = (query = {}) =>
  request(ENDPOINTS.prescriptions.refillList, { query });

/**
 * POST /pharmacist/refills/{id}/approve — OPS-060: the documented request
 * field is `reason` (optional for approve/fulfill, REQUIRED for reject;
 * backend 400 REFILL_REJECT_REASON_REQUIRED otherwise).
 */
export const approveRefill = (id, reason) =>
  request(ENDPOINTS.prescriptions.refillApprove, { params: { id }, data: reason ? { reason } : undefined });

/** POST /pharmacist/refills/{id}/reject — reason REQUIRED by contract */
export const rejectRefill = (id, reason) =>
  request(ENDPOINTS.prescriptions.refillReject, { params: { id }, data: { reason } });

/** POST /pharmacist/refills/{id}/fulfill (APPROVED → FULFILLED, terminal) */
export const fulfillRefill = (id, reason) =>
  request(ENDPOINTS.prescriptions.refillFulfill, { params: { id }, data: reason ? { reason } : undefined });
