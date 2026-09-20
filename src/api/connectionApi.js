import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * Patient↔Pharmacy connection API (Pharmacy Phase-1).
 *
 * ONE shared contract with the Patient App — the panel never creates codes
 * (that is the patient's side) and never searches patients by identity. The
 * pharmacist only:
 *   1. VALIDATES the short code the patient generated in their app
 *      (GET /connection-requests/lookup — rate-limited 5/min server-side),
 *   2. ACCEPTS or REJECTS the pending request
 *      (POST /connection-requests/{id}/accept|reject — accept is
 *      membership-gated server-side and single-use/replay-safe),
 *   3. READS the pharmacy-scoped connection list
 *      (GET /pharmacy/connections — safe projection, opaque patient refs,
 *      no PII by contract).
 */

/** GET /connection-requests/lookup?code= — validate a patient's 6-digit code */
export const lookupConnectionRequest = (code) =>
  request(ENDPOINTS.connections.lookup, { query: { code } });

/** POST /connection-requests/{id}/accept — single-use, membership-gated */
export const acceptConnectionRequest = (id) =>
  request(ENDPOINTS.connections.accept, { params: { id } });

/** POST /connection-requests/{id}/reject */
export const rejectConnectionRequest = (id) =>
  request(ENDPOINTS.connections.reject, { params: { id } });

/** GET /pharmacy/connections?status= — this pharmacy's connections only */
export const listPharmacyConnections = (query = {}) =>
  request(ENDPOINTS.pharmacy.connections, { query });
