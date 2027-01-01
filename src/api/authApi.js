import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

// Panel credentials never use the mobile-only /auth/login audience. The
// backend re-checks the current DB role before issuing either token.
export const login = (data) => request(ENDPOINTS.auth.panelLogin, { data });

export const registerPharmacist = (data) =>
  request(ENDPOINTS.auth.registerPharmacist, { data });

export const registerPatient = (data) =>
  request(ENDPOINTS.auth.registerPatient, { data });

export const registerProvider = (data) =>
  request(ENDPOINTS.auth.registerProvider, { data });

/** GET /auth/panel/me — live identity, permissions and staff workspaces. */
export const getMe = () => request(ENDPOINTS.auth.panelMe);

export const refreshToken = (refresh_token) =>
  request(ENDPOINTS.auth.panelRefresh, { data: { refresh_token } });

export const logout = () => request(ENDPOINTS.auth.logout);

export const changePassword = (data) =>
  request(ENDPOINTS.auth.passwordChange, { data });

export const completePasswordReset = (data) =>
  request(ENDPOINTS.auth.passwordReset, { data });
