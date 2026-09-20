import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /medication/catalog */
export const listMedications = (query = {}) =>
  request(ENDPOINTS.medications.catalogList, { query });

/** GET /medication/catalog/{medicationId} */
export const getMedication = (medicationId) =>
  request(ENDPOINTS.medications.catalogDetail, { params: { medicationId } });

/** POST /medication/catalog */
export const createMedication = (data) =>
  request(ENDPOINTS.medications.catalogCreate, { data });

/** PATCH /medication/catalog/{medicationId} */
export const updateMedication = (medicationId, data) =>
  request(ENDPOINTS.medications.catalogUpdate, { params: { medicationId }, data });

/** DELETE /medication/catalog/{medicationId} */
export const deleteMedication = (medicationId) =>
  request(ENDPOINTS.medications.catalogDelete, { params: { medicationId } });

/** GET /medication/my/interactions/{medicationId} (patient-app scoped) */
export const checkDrugInteractions = (medicationId) =>
  request(ENDPOINTS.medications.interactions, { params: { medicationId } });

/**
 * GET /pharmacy/medication-interactions — Phase-2 pharmacy-side pre-check.
 * Connection-gated on the server (the patient must hold an ACTIVE pharmacy
 * connection; anything else is a uniform 404). Backed by the SAME interaction
 * engine as the patient endpoint — real severities or an honest empty list.
 */
export const checkPatientMedicationInteraction = (patientId, medicationId) =>
  request(ENDPOINTS.pharmacy.interactionCheck, {
    query: { patient_id: patientId, medication_id: medicationId },
  });
