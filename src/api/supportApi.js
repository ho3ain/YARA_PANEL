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
  type,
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
    // OPS-082 — narrowing thread-type filter (doctor workspace lists ONLY
    // its own doctor_patient threads; never broadens a scope).
    ...(type ? { type } : {}),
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

/* ─────────── OPS-082 — doctor-patient care thread ─────────── */

/**
 * Open (idempotently) the doctor_patient care thread with one of the
 * doctor's OWN connected patients. The backend derives everything else;
 * ONE active thread per (doctor, patient) — a repeated call returns the
 * SAME conversation. `idempotencyKey` is REQUIRED by the backend and is
 * generated per logical open attempt by the hook (never stored).
 */
export function openDoctorThread({ patient_id, subject, initial_message }, idempotencyKey) {
  return request(ENDPOINTS.support.doctorThreads, {
    data: {
      patient_id,
      ...(subject ? { subject } : {}),
      ...(initial_message ? { initial_message } : {}),
    },
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

/* ─────────── OPS-052 — the ticket detail surface ─────────── */

/**
 * Ticket detail (OPS-043): identity + status/priority/category/assignee/
 * escalated + viewer.scope + BACKEND-calculated allowed_actions +
 * participants + messages_preview. Nothing here is derived client-side.
 */
export function getSupportTicket(ticketId) {
  return request(ENDPOINTS.support.ticketDetail, { params: { ticket_id: ticketId } });
}

/**
 * The message thread (OPS-046): bounded cursor pagination — `before_seq`
 * returns messages with conversation_seq STRICTLY BEFORE the cursor,
 * newest-first, with `next_before_seq`/`has_more` as the ONLY pagination
 * signals. Visibility is enforced in the backend DATA-ACCESS layer.
 */
export function listTicketMessages(ticketId, { before_seq, limit = 30 } = {}) {
  return request(ENDPOINTS.support.ticketMessages, {
    params: { ticket_id: ticketId },
    query: {
      ...(before_seq !== undefined ? { before_seq } : {}),
      limit,
    },
  });
}

/**
 * Post a message (OPS-046/047). `idempotencyKey` is REQUIRED by the backend
 * (missing key → 400); the SAME key + same request replays the original
 * response, same key + different content → 409
 * SUPPORT_IDEMPOTENCY_KEY_CONFLICT. visibility is CUSTOMER|INTERNAL only —
 * SYSTEM is server-only and the author role is server-derived.
 */
export function sendTicketMessage(ticketId, { content, visibility }, idempotencyKey) {
  return request(ENDPOINTS.support.ticketMessageCreate, {
    params: { ticket_id: ticketId },
    data: { content, visibility },
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

/** Mark THIS ticket read for the current actor (per-actor last_read_at). */
export function markTicketRead(ticketId) {
  return request(ENDPOINTS.support.ticketRead, {
    params: { ticket_id: ticketId },
    data: {},
  });
}

/** Set priority — backend-audited, `support.ticket.priority` on the server. */
export function setTicketPriority(ticketId, priority) {
  return request(ENDPOINTS.support.ticketPriority, {
    params: { ticket_id: ticketId },
    data: { priority },
  });
}

/** Move to an existing ENABLED category — `support.ticket.category`. */
export function setTicketCategory(ticketId, categoryId) {
  return request(ENDPOINTS.support.ticketCategory, {
    params: { ticket_id: ticketId },
    data: { category_id: categoryId },
  });
}

/** Assign (uuid) / unassign (null) — backend validates active same-org staff. */
export function setTicketAssignee(ticketId, assigneeId) {
  return request(ENDPOINTS.support.ticketAssignee, {
    params: { ticket_id: ticketId },
    data: { assignee_id: assigneeId },
  });
}

/**
 * Lifecycle transition (OPS-042 state machine). 409 TICKET_CHANGED on
 * concurrent modification; reopen = transition to OPEN (RESOLVED/CLOSED
 * only, 7-day window enforced server-side).
 */
export function setTicketStatus(ticketId, { status, resolution_summary, escalated } = {}) {
  return request(ENDPOINTS.support.ticketStatus, {
    params: { ticket_id: ticketId },
    data: {
      status,
      ...(resolution_summary ? { resolution_summary } : {}),
      // Same-status + escalated:true is the backend's escalation path (not a
      // status move); the state machine still owns every transition rule.
      ...(escalated === true ? { escalated: true } : {}),
    },
  });
}

/**
 * The OPS-042 transition graph, mirrored for TRUTHFUL UI OPTIONS ONLY — the
 * backend state machine remains the sole authority and rejects any illegal
 * transition. Offering only graph-reachable targets keeps the panel from
 * inviting guaranteed-to-fail mutations.
 */
/* ─────────── OPS-053 — customer context ─────────── */

/**
 * Minimum-necessary customer context (OPS-045). `access_reason` is the
 * EXACT contract value `ticket_id` — free-form reasons are rejected by the
 * backend (SUPPORT_CONTEXT_REASON_INVALID) and are never sent. Every access
 * (including this read) is audited server-side with returned field KEYS
 * only. The projection is an explicit allow-list: account + product_state
 * always (read_basic), care_summary only when the actor holds read_care.
 */
export function getCustomerContext(ticketId) {
  return request(ENDPOINTS.support.ticketContext, {
    params: { ticket_id: ticketId },
    query: { access_reason: "ticket_id" },
  });
}

/* ─────────── OPS-054 — Admin support management ─────────── */

/** ALL categories incl. disabled (management view; audited gate inside). */
export function listAdminSupportCategories() {
  return request(ENDPOINTS.admin.supportCategoryList);
}

export function createSupportCategory({ slug, name_fa, parent_id } = {}) {
  return request(ENDPOINTS.admin.supportCategoryCreate, {
    data: { slug, name_fa, ...(parent_id ? { parent_id } : {}) },
  });
}

/**
 * Lifecycle update. slug is immutable; NO hard delete exists — `enabled`
 * IS the lifecycle (existing tickets keep their category history).
 */
export function updateSupportCategory(categoryId, { name_fa, enabled, parent_id } = {}) {
  return request(ENDPOINTS.admin.supportCategoryUpdate, {
    params: { category_id: categoryId },
    data: {
      ...(name_fa !== undefined ? { name_fa } : {}),
      ...(enabled !== undefined ? { enabled } : {}),
      ...(parent_id !== undefined ? { parent_id } : {}),
    },
  });
}

/** REAL open-ticket counts per assignee (server GROUP BY — never client math). */
export function getSupportTeamWorkload(orgId) {
  return request(ENDPOINTS.admin.supportTeamWorkload, {
    params: { org_id: orgId },
  });
}

/** OPS-012 roster — canonical organization_member projection. */
export function listOrgMembers(orgId) {
  return request(ENDPOINTS.admin.orgMembersList, {
    params: { org_id: orgId },
  });
}

export function addOrgMember(orgId, { user_id, role_in_org } = {}) {
  return request(ENDPOINTS.admin.orgMemberAdd, {
    params: { org_id: orgId },
    data: { user_id, role_in_org },
  });
}

/** OPS-012 suspension — server-side immediate access cutoff, audited. */
export function setOrgMemberStatus(orgId, memberId, status) {
  return request(ENDPOINTS.admin.orgMemberStatus, {
    params: { org_id: orgId, member_id: memberId },
    data: { status },
  });
}

export const SUPPORT_TICKET_TRANSITIONS = {
  NEW: ["OPEN", "IN_PROGRESS", "WAITING_USER"],
  OPEN: ["IN_PROGRESS", "WAITING_USER", "RESOLVED", "CLOSED"],
  IN_PROGRESS: ["OPEN", "WAITING_USER", "RESOLVED", "CLOSED"],
  WAITING_USER: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: ["CLOSED", "OPEN"],
  CLOSED: ["OPEN"],
};
