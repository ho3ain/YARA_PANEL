import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * POST /pharmacist/prescriptions — Phase-2 contract: the patient must hold an
 * ACTIVE pharmacy connection (otherwise 404 PATIENT_NOT_CONNECTABLE). The
 * response is the safe pharmacy row (prescription_id, status PENDING, items…).
 */
export const createPrescription = (data) =>
  request(ENDPOINTS.prescriptions.pharmacistCreate, { data });

/** GET /pharmacist/prescriptions/{id} — creator-scoped detail (404, no IDOR) */
export const getPharmacistPrescription = (id) =>
  request(ENDPOINTS.prescriptions.pharmacistDetail, { params: { id } });

/** GET /pharmacist/prescriptions/search — {search, status, patientId, page, limit} */
export const searchPharmacistPrescriptions = (query) =>
  request(ENDPOINTS.prescriptions.pharmacistSearch, { query });

/** POST /pharmacist/refills/detect */
export const detectRefillNeeds = (data) =>
  request(ENDPOINTS.prescriptions.refillDetect, { data });

/** GET /patient/prescriptions/my */
export const getMyPrescriptions = () =>
  request(ENDPOINTS.prescriptions.patientList);

/** GET /patient/prescriptions/{id} */
export const getPatientPrescription = (id) =>
  request(ENDPOINTS.prescriptions.patientDetail, { params: { id } });

/** POST /patient/prescriptions/{id}/accept */
export const acceptPrescription = (id) =>
  request(ENDPOINTS.prescriptions.patientAccept, { params: { id } });
