import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-050 — reader calls against the CONTENT platform (the ONE FAQ source,
 * OPS-004 decision #10). `GET /content/articles` returns PUBLISHED articles
 * only; the search parameter is `q` (verified against the backend DTO — the
 * spec historically mis-documented it as `search`). NOTE (locked backend
 * contract): the endpoint answers roles PATIENT/CAREGIVER/ADMIN — a support-
 * role agent receives 403, which the FAQ page renders as a distinct
 * forbidden state (never as "empty").
 */
export function listContentArticles({ q, page = 1, limit = 20 } = {}) {
  return request(ENDPOINTS.content.articlesList, {
    query: {
      ...(q ? { q } : {}),
      page,
      limit,
    },
  });
}
