import api, { AUTH_PATHS, clearSessionTokens, normalizeApiError } from "./client";
import { buildPath } from "./endpoints";

/** Call a registered endpoint with concrete path params / query / body. */
export function request(endpoint, { params = {}, query, data, paramsSerializer, headers, responseType } = {}) {
  const path = buildPath(endpoint, params);
  return api.request({
    method: endpoint.method,
    url: path,
    params: query,
    data,
    ...(responseType ? { responseType } : {}),
    // OPS-051 — repeatable query arrays (`status=OPEN&status=NEW`). axios'
    // default would send `status[]=…`, a key the backend DTO does not bind,
    // silently dropping the filter. Opt-in per call; existing callers are
    // unchanged.
    ...(paramsSerializer ? { paramsSerializer: { serialize: paramsSerializer } } : {}),
    // OPS-052 — Idempotency-Key and friends are passed verbatim.
    ...(headers ? { headers } : {}),
  });
}

/**
 * OPS-051 — query serializer for REPEATABLE backend arrays: `status=A&status=B`
 * exactly as the backend DTO (@Transform(toArray)) and the OpenAPI spec
 * ("repeatable") define. undefined/null/'' are dropped (no empty-param noise);
 * every scalar is String()-ed (numbers/booleans survive intact).
 */
export function serializeQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null || item === "") continue;
        search.append(key, String(item));
      }
    } else {
      search.append(key, String(value));
    }
  }
  return search.toString();
}

export { normalizeApiError, clearSessionTokens, AUTH_PATHS };
