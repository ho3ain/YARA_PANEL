import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const login = (data) => request(ENDPOINTS.auth.login, { data });

export const registerPharmacist = (data) =>
  request(ENDPOINTS.auth.registerPharmacist, { data });

export const registerPatient = (data) =>
  request(ENDPOINTS.auth.registerPatient, { data });

export const registerProvider = (data) =>
  request(ENDPOINTS.auth.registerProvider, { data });

/** GET /auth/me — the real identity contract (was wrongly POST before OPS-022). */
export const getMe = () => request(ENDPOINTS.auth.me);

export const refreshToken = (refresh_token) =>
  request(ENDPOINTS.auth.refresh, { data: { refresh_token } });

export const logout = () => request(ENDPOINTS.auth.logout);

export const changePassword = (data) =>
  request(ENDPOINTS.auth.passwordChange, { data });

export const completePasswordReset = (data) =>
  request(ENDPOINTS.auth.passwordReset, { data });
