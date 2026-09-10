import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** POST /pharmacist/prescriptions */
export const createPrescription = (data) =>
  request(ENDPOINTS.prescriptions.pharmacistCreate, { data });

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
