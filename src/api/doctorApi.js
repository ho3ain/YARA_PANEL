import { request } from "./http";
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
