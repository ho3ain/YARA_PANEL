import { request, serializeQuery } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-051 — the Support inbox API surface over the OPS-043 contract.
 *
 * The list scope is SERVER-DERIVED (the actor's active support-team orgs +
 * their own tickets by relationship): the panel never sends an
 * organization_id and can never widen what it is allowed to see. Filters
 * only narrow. `status`/`priority` are REPEATABLE query arrays, serialized
 * exactly as the backend DTO binds them (`status=OPEN&status=NEW`) — axios'

 * default `status[]=…` would be silently stripped and the filter would
 * vanish. Pagination is 1-based server-side with a hard limit of 100.
 */

/** The exact sort orders the backend DTO accepts (SUPPORT_SORT_ORDERS). */
export const SUPPORT_SORT_ORDERS = [
  "updated_desc",
  "updated_asc",
  "created_desc",
  "created_asc",
];

/** The exact statuses/priorities from the backend contract. */
export const SUPPORT_TICKET_STATUSES = [
  "NEW",
  "OPEN",
  "IN_PROGRESS",
  "WAITING_USER",
  "RESOLVED",
  "CLOSED",
];
export const SUPPORT_TICKET_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

/** Server hard bound (DTO @Max) — requests are always bounded by this. */
export const SUPPORT_TICKETS_MAX_LIMIT = 100;

/**
 * Build the list request params from UI state. Only CONTRACTED parameters
 * are ever emitted: q(≤64), status[], priority[], category(uuid),
 * assignee(me|none|uuid), escalated(bool), updated_from/to(ISO date-time),
 * sort, page(≥1), limit(≤100). No organization_id — the scope is
 * server-derived; no invented fields.
 */
export function buildTicketListParams({
  q,
  status = [],
  priority = [],
  category,
  assignee,
  escalated,
  updatedFrom,
  updatedTo,
  sort = "updated_desc",
  page = 1,
  limit = 20,
} = {}) {
  return {
    page,
    limit: Math.min(limit, SUPPORT_TICKETS_MAX_LIMIT),
    sort,
    ...(q ? { q: q.slice(0, 64) } : {}),
    ...(status.length ? { status } : {}),
    ...(priority.length ? { priority } : {}),
    ...(category ? { category } : {}),
    ...(assignee ? { assignee } : {}),
    ...(escalated === true || escalated === false ? { escalated } : {}),
    ...(updatedFrom ? { updated_from: updatedFrom } : {}),
    ...(updatedTo ? { updated_to: updatedTo } : {}),
  };
}

/**
 * The support inbox list. `params` comes from buildTicketListParams — the
 * page never assembles raw query objects by hand.
 */
export function listSupportTickets(params) {
  const query = buildTicketListParams(params);
  return request(ENDPOINTS.support.ticketsList, {
    query,
    paramsSerializer: serializeQuery,
  });
}

/** Enabled support categories — the REAL options of the category filter. */
export function listSupportCategories() {
  return request(ENDPOINTS.support.categoriesList);
}
