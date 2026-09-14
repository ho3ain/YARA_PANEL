import { request } from "./http";
import { openDoctorThread as openDoctorThreadBase } from "./supportApi";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-080 — the doctor profile surface. The backend capability ALREADY
 * exists (OPS-013): GET/PATCH /doctor/profile/me with current-actor
 * semantics. Verification state is READ-ONLY (never writable here); the
 * contract carries NO specialty field (documented — never fabricated).
 */

/** GET /doctor/profile/me */
export const getDoctorProfile = () => request(ENDPOINTS.doctorProfile.me);

/** PATCH /doctor/profile/me — names + license only (whitelist DTO server-side) */
export const updateDoctorProfile = (data) =>
  request(ENDPOINTS.doctorProfile.updateMe, { data });

/**
 * OPS-081 — «My Patients» (relationship-scoped). The SERVER derives the
 * scope from the actor's live doctor connections; there is no doctor_id /
 * ownership parameter to pass, ever. L0 identity + relationship metadata
 * only — no invented adherence/follow-up/last-activity fields.
 */

/** GET /doctor/patients — {page, limit} → {total, page, limit, patients:[…]} */
export const getDoctorPatients = (query = {}) =>
  request(ENDPOINTS.doctorPatients.list, { query });

/** GET /doctor/patients/{patientId}/overview — policy-decided minimum projection */
export const getDoctorPatientOverview = (patientId) =>
  request(ENDPOINTS.doctorPatients.overview, { params: { patientId } });

/**
 * OPS-082 — open (idempotently) the doctor↔patient care thread with one of
 * the doctor's OWN connected patients. The doctor workspace keeps its own
 * named facade, but the wire contract is the ONE conversation model
 * (POST /support/tickets/doctor-threads) — no parallel client surface.
 */
export const openDoctorThread = (payload, idempotencyKey) =>
  openDoctorThreadBase(payload, idempotencyKey);
