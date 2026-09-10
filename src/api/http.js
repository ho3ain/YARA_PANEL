import api, { AUTH_PATHS, clearSessionTokens, normalizeApiError, sessionExpired } from "./client";
import { ENDPOINTS, buildPath } from "./endpoints";

/** Call a registered endpoint with concrete path params / query / body. */
export function request(endpoint, { params = {}, query, data } = {}) {
  const path = buildPath(endpoint, params);
  return api.request({
    method: endpoint.method,
    url: path,
    params: query,
    data,
  });
}

export { normalizeApiError, clearSessionTokens, AUTH_PATHS };
