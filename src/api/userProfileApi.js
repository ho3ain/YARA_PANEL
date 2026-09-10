import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /pharmacist/profile/me */
export const getPharmacistProfile = () =>
  request(ENDPOINTS.profile.pharmacistMe);

/** PATCH /pharmacist/profile/me */
export const updatePharmacistProfile = (data) =>
  request(ENDPOINTS.profile.pharmacistUpdate, { data });
