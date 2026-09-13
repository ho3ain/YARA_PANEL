import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** POST /pharmacy */
export const createPharmacy = (data) =>
  request(ENDPOINTS.pharmacy.create, { data });

/**
 * OPS-070 — GET /pharmacy/dashboard
 * Real, pharmacy-scoped aggregates only: refills per contract status,
 * canonical customers (total + new in range), low-stock inventory count.
 * The backend derives every number; this client invents nothing.
 */
export const getPharmacyDashboard = (query = {}) =>
  request(ENDPOINTS.pharmacy.dashboard, { query });

/** GET /pharmacy — {page, limit, search, is_active} */
export const listPharmacies = (query = {}) =>
  request(ENDPOINTS.pharmacy.list, { query });

/** PATCH /pharmacy/{pharmacy_id} */
export const updatePharmacy = (pharmacyId, data) =>
  request(ENDPOINTS.pharmacy.update, { params: { pharmacy_id: pharmacyId }, data });

/** POST /pharmacy/branch */
export const createBranch = (data) =>
  request(ENDPOINTS.pharmacy.createBranch, { data });

/** GET /pharmacy/branch/by-pharmacy/{pharmacy_id} */
export const listBranches = (pharmacyId) =>
  request(ENDPOINTS.pharmacy.listBranches, { params: { pharmacy_id: pharmacyId } });
