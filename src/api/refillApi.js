import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /pharmacist/refills — {page, limit}; the status tab uses the detect/queue flow. */
export const getRefillRequests = (query = {}) =>
  request(ENDPOINTS.prescriptions.refillList, { query });

/** POST /pharmacist/refills/{id}/approve */
export const approveRefill = (id, note) =>
  request(ENDPOINTS.prescriptions.refillApprove, { params: { id }, data: note ? { note } : undefined });

/** POST /pharmacist/refills/{id}/reject */
export const rejectRefill = (id, note) =>
  request(ENDPOINTS.prescriptions.refillReject, { params: { id }, data: note ? { note } : undefined });

/** POST /pharmacist/refills/{id}/fulfill */
export const fulfillRefill = (id, note) =>
  request(ENDPOINTS.prescriptions.refillFulfill, { params: { id }, data: note ? { note } : undefined });
