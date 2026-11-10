import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuth } from "../context/AuthContext";
import {
  searchPharmacistPrescriptions,
  detectRefillNeeds,
  getPharmacistPrescription,
  createPrescription,
} from "./prescriptionApi";
import { checkPatientMedicationInteraction } from "./medicationApi";
import {
  addFavoriteMedication,
  archivePrescriptionTemplate,
  createPrescriptionTemplate,
  duplicatePrescriptionTemplate,
  listFavoriteMedications,
  listPrescriptionTemplates,
  markPrescriptionTemplateUsed,
  removeFavoriteMedication,
  setPrescriptionTemplateFavorite,
  updatePrescriptionTemplate,
} from "./prescriptionTemplateApi";
import {
  getRefillRequests,
  approveRefill,
  rejectRefill,
  fulfillRefill,
} from "./refillApi";
import {
  getPharmacyStaffRoster,
  invitePharmacyStaff,
  revokeStaffInvite,
  acceptStaffInvite,
  setStaffMemberStatus,
  removeStaffMember,
} from "./pharmacyStaffApi";
import {
  getPharmacistProfile,
  updatePharmacistProfile,
} from "./userProfileApi";
import { getPharmacyDashboard, getMyPharmacy } from "./pharmacyApi";
import {
  acceptConnectionRequest,
  listPharmacyConnections,
  lookupConnectionRequest,
  rejectConnectionRequest,
} from "./connectionApi";
import { getDoctorProfile, updateDoctorProfile } from "./doctorApi";
import {
  getDoctorPatientOverview,
  getDoctorPatients,
  openDoctorThread,
} from "./doctorApi";
import {
  addAdminJourneyStep,
  changeAdminArticleStatus,
  changeAdminCampaignStatus,
  createAdminArticle,
  createAdminCampaign,
  createAdminHealthGoal,
  createAdminJourney,
  createAdminTag,
  createAdminTopic,
  createAdminTreatmentStage,
  deleteAdminSegment,
  deleteAdminTopic,
  estimateAdminSegment,
  getAdminArticle,
  getAdminArticleAudit,
  getAdminCampaign,
  getAdminCampaignAnalytics,
  getAdminJourney,
  getAdminSegment,
  getAdminTaxonomyLimits,
  listAdminArticles,
  listAdminCampaigns,
  listAdminHealthGoals,
  listAdminJourneys,
  listAdminSegments,
  listAdminTags,
  listAdminTopics,
  listAdminTreatmentStages,
  publishAdminJourney,
  runAdminArticleQualityGate,
  runAdminCampaignActivation,
  scheduleAdminArticle,
  scheduleAdminCampaign,
  updateAdminArticle,
  updateAdminTopic,
  upsertAdminSegment,
} from "./contentAdminApi";
import { getNotificationChannelStatus } from "./notificationAdminApi";
import { listBranches } from "./pharmacyApi";
import { getUnreadCount } from "./notificationApi";
import { listContentArticles } from "./contentApi";
import {
  listSupportTickets,
  listSupportCategories,
  getSupportTicket,
  listTicketMessages,
  sendTicketMessage,
  markTicketRead,
  setTicketPriority,
  setTicketCategory,
  setTicketAssignee,
  setTicketStatus,
  getCustomerContext,
  listAdminSupportCategories,
  createSupportCategory,
  updateSupportCategory,
  getSupportTeamWorkload,
  listOrgMembers,
  addOrgMember,
  setOrgMemberStatus,
} from "./supportApi";
import {
  getAdminOverview,
  getAdminOverviewTrend,
  getAdminOverviewHealth,
  createStaffUser,
  listAdminUsers,
  setUserStatus,
  updateUserRole,
  requestUserPasswordReset,
  issueTemporaryPassword,
  getAdminUser,
  getAdminUserHealth,
  listAdminAudit,
  listAdminOrganizations,
  listAdminPharmacies,
  listAdminDoctors,
  getAdminVerificationQueue,

  getAdminAnalyticsSummary,
} from "./adminApi";

/**
 * Domain query hooks (OPS-024). Query keys are DETERMINISTIC and
 * SESSION-AWARE: every key carries the signed-in user's id so a cached row
 * can never be served across accounts, on top of clearSessionCache() on
 * logout. Hooks exist ONLY for real endpoints (the API contract layer).
 */
function useSessionScope() {
  const { user } = useAuth();
  return user?.user_id ?? "anonymous";
}

export const queryKeys = {
  unreadCount: (userId) => ["notifications", "unread-count", userId],
  pharmacistPrescriptions: (userId, filters) => [
    "pharmacy",
    "prescriptions",
    userId,
    filters,
  ],
  pharmacistRefills: (userId, status) => ["pharmacy", "refills", userId, status],
  // Phase-2 — single prescription detail (server-authoritative).
  pharmacistPrescriptionDetail: (userId, id) => [
    "pharmacy",
    "prescriptions",
    "detail",
    userId,
    id,
  ],
  // Phase-2 — connection-gated interaction pre-check on the create form.
  pharmacyInteractionCheck: (userId, patientId, medicationId) => [
    "pharmacy",
    "interaction-check",
    userId,
    patientId,
    medicationId,
  ],
  pharmacistProfile: (userId) => ["pharmacy", "profile", userId],
  // PHR Phase-3 — the SERVER-DERIVED current pharmacy (GET /pharmacy/me).
  myPharmacy: (userId) => ["pharmacy", "me", userId],
  // OPS-070 — the pharmacy workspace dashboard projection.
  pharmacyDashboard: (userId) => ["pharmacy", "dashboard", userId],
  // Pharmacy Phase-1 / PHR Phase-4 — this pharmacy's Connected Patients
  // (safe projection). page/limit joined the key when the list became truly
  // paginated server-side.
  pharmacyConnections: (userId, status, page, limit) => [
    "pharmacy",
    "connections",
    userId,
    status ?? "ALL",
    page ?? 1,
    limit ?? 50,
  ],
  // QUICK PRESCRIPTION — pharmacist-owned templates (the acting user is part of
  // the key: the list is never shared across accounts or sessions).
  prescriptionTemplates: (userId, params) => [
    "pharmacy",
    "prescription-templates",
    userId,
    params ?? {},
  ],
  // QUICK PRESCRIPTION — the explicit favorite-medication shortcut list.
  favoriteMedications: (userId) => [
    "pharmacy",
    "favorite-medications",
    userId,
  ],
  // OPS-080 — the doctor profile (current actor; verification READ-ONLY).
  doctorProfile: (userId) => ["doctor", "profile", userId],
  // OPS-081 — relationship-scoped patient list + overview.
  doctorPatients: (userId, params) => ["doctor", "patients", userId, params],
  // OPS-082 — the doctor's care threads (type=doctor_patient list).
  doctorThreads: (userId, params) => ["doctor", "threads", userId, params],

  // OPS-090 — admin content workspace (role-gated server side; cache is
  // session-scoped like every other admin query).
  contentAdminArticles: (viewerId, params) => [
    "content",
    "admin",
    "articles",
    viewerId,
    params,
  ],
  contentAdminArticle: (viewerId, id) => [
    "content",
    "admin",
    "article",
    viewerId,
    id,
  ],
  contentAdminArticleAudit: (viewerId, id) => [
    "content",
    "admin",
    "article-audit",
    viewerId,
    id,
  ],
  contentAdminTopics: (viewerId) => ["content", "admin", "topics", viewerId],
  contentAdminTags: (viewerId) => ["content", "admin", "tags", viewerId],
  // OPS-091 — taxonomy admin lists (single admin session cache).
  contentAdminTaxonomyLimits: (viewerId) => [
    "content",
    "admin",
    "taxonomy-limits",
    viewerId,
  ],
  contentAdminHealthGoals: (viewerId) => [
    "content",
    "admin",
    "health-goals",
    viewerId,
  ],
  contentAdminTreatmentStages: (viewerId) => [
    "content",
    "admin",
    "treatment-stages",
    viewerId,
  ],
  // OPS-092 — segments / journeys / campaigns (admin, server-paginated).
  contentAdminSegments: (viewerId, params) => [
    "content",
    "admin",
    "segments",
    viewerId,
    params,
  ],
  contentAdminSegment: (viewerId, id) => [
    "content",
    "admin",
    "segment",
    viewerId,
    id,
  ],
  contentAdminJourneys: (viewerId) => ["content", "admin", "journeys", viewerId],
  contentAdminJourney: (viewerId, id) => [
    "content",
    "admin",
    "journey",
    viewerId,
    id,
  ],
  contentAdminCampaigns: (viewerId, params) => [
    "content",
    "admin",
    "campaigns",
    viewerId,
    params,
  ],
  contentAdminCampaign: (viewerId, id) => [
    "content",
    "admin",
    "campaign",
    viewerId,
    id,
  ],
  contentAdminCampaignAnalytics: (viewerId, id) => [
    "content",
    "admin",
    "campaign-analytics",
    viewerId,
    id,
  ],
  // OPS-100 — truthful notification channel status (admin, aggregate only).
  notificationChannelStatus: (viewerId) => [
    "notifications",
    "channel-status",
    viewerId,
  ],
  // OPS-102 — operations analytics summary (admin, aggregate only).
  adminAnalytics: (userId, params) => [
    "admin",
    "analytics",
    userId,
    params.workspace,
    params.from,
    params.to,
  ],
  doctorPatientOverview: (userId, patientId) => [
    "doctor",
    "patients",
    userId,
    "overview",
    patientId,
  ],
  // PHR Phase-4 — the OPS-072 «customers» keys are gone: the pharmacy panel
  // speaks Connected Patients (the connection domain), not CRM. The branch
  // surface keeps its own key.
  pharmacyBranches: (userId, pharmacyId) => [
    "pharmacy",
    "branches",
    userId,
    pharmacyId,
  ],
  adminOverview: (userId, range) => ["admin", "overview", userId, range],
  adminOverviewTrend: (userId, range) => [
    "admin",
    "overview-trend",
    userId,
    range,
  ],
  adminOverviewHealth: (userId) => ["admin", "overview-health", userId],
  adminUsers: (userId, params) => ["admin", "users", userId, params],
  adminUserDetail: (viewerId, targetId) => ["admin", "user", viewerId, targetId],
  adminUserHealth: (viewerId, targetId, reason) => [
    "admin",
    "user-health",
    viewerId,
    targetId,
    reason,
  ],
  adminAudit: (viewerId, filters) => ["admin", "audit", viewerId, filters],
  contentArticles: (viewerId, filters) => [
    "content",
    "articles",
    viewerId,
    filters,
  ],
  // OPS-051 — the params object IS the key: every filter/page change is a
  // new deterministic key, so react-query issues EXACTLY one request per
  // intended change and identical views share one cache entry.
  supportTickets: (viewerId, params) => [
    "support",
    "tickets",
    viewerId,
    params,
  ],
  supportCategories: (viewerId) => ["support", "categories", viewerId],
  // OPS-052 — per-ticket keys, still session-scoped.
  supportTicket: (viewerId, ticketId) => ["support", "ticket", viewerId, ticketId],
  supportTicketMessages: (viewerId, ticketId) => [
    "support",
    "ticket-messages",
    viewerId,
    ticketId,
  ],
  // OPS-053 — keyed user+ticket+params; the exact access reason is part of
  // the key shape via the request itself.
  supportTicketContext: (viewerId, ticketId) => [
    "support",
    "customer-context",
    viewerId,
    ticketId,
    { access_reason: "ticket_id" },
  ],
  // OPS-054 — admin management keys (still session-scoped).
  supportAdminCategories: (viewerId) => [
    "admin",
    "support-categories",
    viewerId,
  ],
  orgMembers: (viewerId, orgId) => ["admin", "org-members", viewerId, orgId],
  supportTeamWorkload: (viewerId, orgId) => [
    "admin",
    "support-workload",
    viewerId,
    orgId,
  ],
  adminRoster: (viewerId, kind, filters) => [
    "admin",
    "roster",
    kind,
    viewerId,
    filters,
  ],
  adminVerifications: (viewerId, status, entityType) => [
    "admin",
    "verifications",
    viewerId,
    status,
    entityType ?? "all",
  ],
};

/**
 * OPS-102 — GET /admin/analytics/summary. `params` must have a stable
 * identity (callers memoize): { workspace, from?, to? }. The response is
 * rendered exactly as the server computed it — no client-side aggregation.
 */
export function useAdminAnalyticsSummary(params) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminAnalytics(userId, params),
    queryFn: async () => (await getAdminAnalyticsSummary(params)).data,
    enabled: userId !== "anonymous",
    staleTime: 60_000,
  });
}

/** GET /admin/overview — aggregate KPIs (OPS-030); admin workspace only. */
export function useAdminOverview(range = {}) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminOverview(userId, range),
    queryFn: async () => (await getAdminOverview(range)).data,
    enabled: userId !== "anonymous",
    staleTime: 60_000,
  });
}

/**
 * DASHBOARD UPGRADE — GET /admin/overview/trend: the daily series behind the
 * dashboard trend chart. The `range` object must have a stable identity
 * (callers memoize); the key is session-scoped so a cached chart never leaks
 * across accounts. The panel renders the server's dense days verbatim.
 */
export function useAdminOverviewTrend(range = {}) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminOverviewTrend(userId, range),
    queryFn: async () => (await getAdminOverviewTrend(range)).data,
    enabled: userId !== "anonymous",
    staleTime: 60_000,
  });
}

/**
 * DASHBOARD UPGRADE — GET /admin/overview/health: measured platform checks.
 * No auto-refetch loop: a health widget that silently re-polls could flap
 * between statuses without the operator noticing; the refresh is explicit
 * (retry/section reload), keeping every displayed status deliberate.
 */
export function useAdminOverviewHealth() {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminOverviewHealth(userId),
    queryFn: async () => (await getAdminOverviewHealth()).data,
    enabled: userId !== "anonymous",
    staleTime: 30_000,
  });
}

/**
 * OPS-031 — GET /admin/users. params object must have a stable identity
 * (callers memoize); the key carries the signed-in user id so a cached page
 * never leaks across accounts.
 */
export function useAdminUsers(params = {}) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminUsers(userId, params),
    queryFn: async () => (await listAdminUsers(params)).data,
    enabled: userId !== "anonymous",
    placeholderData: (previous) => previous, // keep the previous page while paging
  });
}

/**
 * SUPER-ADMIN FOUNDATION §9-§11 — the real user-management mutations.
 *
 * All three hit the OPS-010 provisioning surface behind `users.manage`; the
 * service owns every rule (staff-roles-only, self-lockout, last-active-admin
 * and last-active-super-admin guards, audit with the real actor). Nothing here
 * is optimistic: on success the authoritative list/detail are invalidated and
 * re-read from the server, and on failure the raw error is handed to the page
 * so it can map the status to an honest Persian message — a refusal is never
 * presented as a success.
 */
export function useCreateStaffUser() {
  const viewerId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto) => createStaffUser(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users", viewerId] });
    },
  });
}

export function useUpdateUserRole() {
  const viewerId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) => updateUserRole(userId, role),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["admin", "users", viewerId] });
      qc.invalidateQueries({ queryKey: ["admin", "user", viewerId, variables.userId] });
    },
  });
}

export function useRequestUserPasswordReset() {
  const viewerId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => requestUserPasswordReset(userId),
    onSuccess: (_data, userId) => {
      qc.invalidateQueries({ queryKey: ["admin", "users", viewerId] });
      qc.invalidateQueries({ queryKey: ["admin", "user", viewerId, userId] });
    },
  });
}

export function useIssueTemporaryPassword() {
  const viewerId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => issueTemporaryPassword(userId),
    onSuccess: (_data, userId) => {
      qc.invalidateQueries({ queryKey: ["admin", "users", viewerId] });
      qc.invalidateQueries({ queryKey: ["admin", "user", viewerId, userId] });
    },
  });
}

export function useSetUserStatus() {
  const viewerId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status, reason }) => setUserStatus(userId, status, reason),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["admin", "users", viewerId] });
      qc.invalidateQueries({ queryKey: ["admin", "user", viewerId, variables.userId] });
    },
  });
}

/** OPS-032 — GET /admin/users/{id}: L0/L1 detail (no clinical fields at all). */
export function useAdminUserAudit(userId, enabled) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: ["admin", "user-audit", viewerId, userId],
    queryFn: async () =>
      (await listAdminAudit({ entity_id: userId, page: 1, limit: 20 })).data,
    enabled: Boolean(enabled && userId && viewerId !== "anonymous"),
  });
}

export function useAdminUser(userId) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminUserDetail(viewerId, userId),
    queryFn: async () => (await getAdminUser(userId)).data,
    enabled: Boolean(userId) && viewerId !== "anonymous",
  });
}

/**
 * OPS-032 — the health section is loaded LAZILY and only with an explicit
 * reason: `enabled` stays false until the viewer submits one, so an
 * unauthorized/unused tab never prefetches clinical data into any cache.
 * Keys remain viewer-scoped; logout clears them (clearSessionCache).
 */
export function useAdminUserHealth(userId, accessReason) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminUserHealth(viewerId, userId, accessReason),
    queryFn: async () => (await getAdminUserHealth(userId, accessReason)).data,
    enabled:
      Boolean(userId) &&
      viewerId !== "anonymous" &&
      typeof accessReason === "string" &&
      accessReason.trim().length > 0,
  });
}

/** OPS-033 — GET /admin/audit: the real audit trail (masked payloads). */
export function useAdminAudit(filters = {}) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminAudit(viewerId, filters),
    queryFn: async () => (await listAdminAudit(filters)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/** OPS-034 — GET /admin/organizations | /admin/pharmacies | /admin/doctors. */
/**
 * OPS-050 — published content articles (the ONE FAQ source). Server-backed
 * search via `q`, server-side pagination; the key is session-scoped like
 * every other cache row. A 403 (locked content roles exclude SUPPORT) is an
 * ERROR state the page must render distinctly — never as an empty list.
 */
export function useContentArticles(filters = {}) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.contentArticles(viewerId, filters),
    queryFn: async () => (await listContentArticles(filters)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/**
 * OPS-051 — the Support inbox list (OPS-043 contract). Session-scoped key;
 * placeholderData keeps the previous page visible while a refetch of the
 * SAME view is in flight. The params come from buildTicketListParams — only
 * contracted parameters ever reach the request.
 */
export function useSupportTickets(params = {}) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportTickets(viewerId, params),
    queryFn: async () => (await listSupportTickets(params)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/**
 * OPS-052 — the ticket detail (backend-calculated allowed_actions etc).
 * Mutation hooks invalidate THIS key after success so the header/actions
 * always re-render from server state (never stale local copies).
 */
export function useSupportTicket(ticketId) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportTicket(viewerId, ticketId),
    queryFn: async () => (await getSupportTicket(ticketId)).data,
    enabled: viewerId !== "anonymous" && Boolean(ticketId),
  });
}

/**
 * OPS-052 — the message thread as an infinite cursor (before_seq). Pages are
 * newest-first (the backend contract); renderers reverse for display.
 */
export function useTicketMessages(ticketId, { limit = 30 } = {}) {
  const viewerId = useSessionScope();

  return useInfiniteQuery({
    queryKey: queryKeys.supportTicketMessages(viewerId, ticketId),
    queryFn: async ({ pageParam }) =>
      (await listTicketMessages(ticketId, { before_seq: pageParam, limit })).data,
    initialPageParam: undefined,
    getNextPageParam: (lastPage) =>
      lastPage?.has_more ? lastPage.next_before_seq : undefined,
    enabled: viewerId !== "anonymous" && Boolean(ticketId),
  });
}

/**
 * OPS-053 — the audited customer context. Explicit-reveal UI: the panel
 * mounts this query for staff viewers; the care_summary level, WHEN the
 * server returned it, stays hidden behind the panel's own «نمایش» control.
 */
export function useCustomerContext(ticketId) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportTicketContext(viewerId, ticketId),
    queryFn: async () => (await getCustomerContext(ticketId)).data,
    enabled: viewerId !== "anonymous" && Boolean(ticketId),
  });
}

/** Base for ticket mutations: invalidate detail + thread after ANY success. */
function useTicketInvalidation(ticketId) {
  const queryClient = useQueryClient();
  const viewerId = useSessionScope();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.supportTicket(viewerId, ticketId),
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.supportTicketMessages(viewerId, ticketId),
    });
    // the inbox list also reflects status/assignee/unread changes
    queryClient.invalidateQueries({ queryKey: ["support", "tickets", viewerId] });
  };
}

/**
 * OPS-052/047 — message send. CONSERVATIVE (no optimistic append): the
 * thread is refetched from the server after a confirmed create, so a message
 * appears exactly when the server has assigned its real conversation_seq.
 * Mutations do NOT retry (queryClient default) — the panel re-submits
 * deliberately with the SAME Idempotency-Key for the same logical send.
 */
export function useSendTicketMessage(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);

  return useMutation({
    mutationFn: ({ content, visibility, idempotencyKey }) =>
      sendTicketMessage(ticketId, { content, visibility }, idempotencyKey).then(
        (r) => r.data,
      ),
    onSuccess: () => invalidate(),
  });
}

/** Per-actor read marker (OPS-046) — one call per logical view. */
export function useMarkTicketRead(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);

  return useMutation({
    mutationFn: () => markTicketRead(ticketId),
    onSuccess: () => invalidate(),
  });
}

export function useSetTicketPriority(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);
  return useMutation({
    mutationFn: (priority) => setTicketPriority(ticketId, priority).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

export function useSetTicketCategory(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);
  return useMutation({
    mutationFn: (categoryId) => setTicketCategory(ticketId, categoryId).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

export function useSetTicketAssignee(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);
  return useMutation({
    mutationFn: (assigneeId) => setTicketAssignee(ticketId, assigneeId).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

/** OPS-042 — 409 TICKET_CHANGED surfaces to the UI, which refetches. */
export function useSetTicketStatus(ticketId) {
  const invalidate = useTicketInvalidation(ticketId);
  return useMutation({
    mutationFn: ({ status, resolution_summary, escalated }) =>
      setTicketStatus(ticketId, { status, resolution_summary, escalated }).then(
        (r) => r.data,
      ),
    onSuccess: () => invalidate(),
  });
}

/* ─────────── OPS-054 — Admin support management ─────────── */

export function useSupportAdminCategories() {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportAdminCategories(viewerId),
    queryFn: async () => (await listAdminSupportCategories()).data,
    enabled: viewerId !== "anonymous",
  });
}

export function useOrgMembers(orgId) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.orgMembers(viewerId, orgId),
    queryFn: async () => (await listOrgMembers(orgId)).data,
    enabled: viewerId !== "anonymous" && Boolean(orgId),
  });
}

export function useSupportTeamWorkload(orgId) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportTeamWorkload(viewerId, orgId),
    queryFn: async () => (await getSupportTeamWorkload(orgId)).data,
    enabled: viewerId !== "anonymous" && Boolean(orgId),
  });
}

function useSupportAdminInvalidation(orgId) {
  const queryClient = useQueryClient();
  const viewerId = useSessionScope();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.supportAdminCategories(viewerId),
    });
    // the staff-facing filter options come from the same canonical table
    queryClient.invalidateQueries({
      queryKey: queryKeys.supportCategories(viewerId),
    });
    if (orgId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.orgMembers(viewerId, orgId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.supportTeamWorkload(viewerId, orgId),
      });
    }
  };
}

export function useCreateSupportCategory(orgId) {
  const invalidate = useSupportAdminInvalidation(orgId);
  return useMutation({
    mutationFn: (input) => createSupportCategory(input).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateSupportCategory(orgId) {
  const invalidate = useSupportAdminInvalidation(orgId);
  return useMutation({
    mutationFn: ({ categoryId, ...patch }) =>
      updateSupportCategory(categoryId, patch).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

/** OPS-012 — server-side immediate access cutoff, audited org.member.*. */
export function useSetOrgMemberStatus(orgId) {
  const invalidate = useSupportAdminInvalidation(orgId);
  return useMutation({
    mutationFn: ({ memberId, status }) =>
      setOrgMemberStatus(orgId, memberId, status).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

export function useAddOrgMember(orgId) {
  const invalidate = useSupportAdminInvalidation(orgId);
  return useMutation({
    mutationFn: (input) => addOrgMember(orgId, input).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

/** Enabled support categories — the REAL options of the category filter. */
export function useSupportCategories() {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.supportCategories(viewerId),
    queryFn: async () => (await listSupportCategories()).data,
    enabled: viewerId !== "anonymous",
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminRoster(kind, filters = {}) {
  const viewerId = useSessionScope();
  const fetchers = {
    organizations: listAdminOrganizations,
    pharmacies: listAdminPharmacies,
    doctors: listAdminDoctors,
  };
  const queryFn = fetchers[kind];

  return useQuery({
    queryKey: queryKeys.adminRoster(viewerId, kind, filters),
    queryFn: async () => (await queryFn(filters)).data,
    enabled: viewerId !== "anonymous" && Boolean(queryFn),
    placeholderData: (previous) => previous,
  });
}

/**
 * OPS-034 — GET /admin/verifications?status=… (default PENDING).
 * ADM-017: entityType ('doctor' | 'pharmacy') is the runbook's Type filter —
 * a REAL server-side query param (the backend only queries the requested
 * kind), never a client-side re-filter of the server list.
 */
export function useAdminVerificationQueue(status = "PENDING", entityType) {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminVerifications(viewerId, status, entityType),
    queryFn: async () =>
      (
        await getAdminVerificationQueue({
          status: status || undefined,
          entity_type: entityType || undefined,
        })
      ).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/** GET /notifications/unread-count → { count } */
export function useUnreadCount(options = {}) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.unreadCount(userId),
    queryFn: async () => (await getUnreadCount()).data,
    enabled: userId !== "anonymous",
    staleTime: 60_000,
    ...options,
  });
}

/** GET /pharmacist/prescriptions/search — filters {search,status,page,limit} */
export function usePharmacistPrescriptions(filters = {}) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.pharmacistPrescriptions(userId, filters),
    queryFn: async () => {
      const res = await searchPharmacistPrescriptions(filters);
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: userId !== "anonymous",
    placeholderData: (previous) => previous, // keep the previous page while paging
  });
}

/**
 * QUICK PRESCRIPTION — the patient-scoped history used by the "start with"
 * panel and the §20 previous-value hints.
 *
 * Two guards on purpose:
 *  - `enabled` requires a selected patient, so an empty patient can never turn
 *    this into a cross-patient query (the "recently used" list must only ever
 *    show THIS connected patient's rows);
 *  - the result is filtered to `patient_id` again client-side as defence in
 *    depth — a wider server response is never rendered as this patient's data.
 */
export function usePatientPrescriptionHistory(patientId, { limit = 20 } = {}) {
  const userId = useSessionScope();
  const filters = { patientId, limit };

  return useQuery({
    queryKey: queryKeys.pharmacistPrescriptions(userId, filters),
    queryFn: async () => {
      const res = await searchPharmacistPrescriptions(filters);
      const rows = Array.isArray(res?.data) ? res.data : [];
      return rows.filter((row) => !patientId || row?.patient_id === patientId);
    },
    enabled: userId !== "anonymous" && Boolean(patientId),
    placeholderData: (previous) => previous,
  });
}

/**
 * Phase-2 — GET /pharmacist/prescriptions/{id}: creator-scoped detail.
 * The server answers 404 for anything that is not this pharmacist's
 * prescription (no IDOR), so the error state is the honest "not found /
 * no access" state — nothing is fabricated client-side.
 */
export function usePharmacistPrescriptionDetail(id) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.pharmacistPrescriptionDetail(userId, id),
    queryFn: async () => {
      const res = await getPharmacistPrescription(id);
      return res.data ?? null;
    },
    enabled: Boolean(id) && userId !== "anonymous",
    retry: false, // a 404 is an answer, not a transient failure
  });
}

/**
 * Phase-2 — POST /pharmacist/prescriptions. A plain mutation + authoritative
 * invalidations (list + dashboard refetch from the server); no optimistic
 * rows, no fabricated success. The caller supplies the idempotency_key so a
 * double-submit can never create two prescriptions.
 */
export function useCreatePrescriptionMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload) => createPrescription(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescriptions", userId] });
      qc.invalidateQueries({ queryKey: queryKeys.pharmacyDashboard(userId) });
    },
  });
}

/**
 * Phase-2 — GET /pharmacy/medication-interactions: the connection-gated
 * pre-check for one (patient, candidate medication) pair. Fires only when
 * BOTH ids exist. `retry: false` so a failed check surfaces immediately as
 * the honest «بررسی تداخل در دسترس نیست» state instead of silently spinning.
 */
export function useMedicationInteractionCheck(patientId, medicationId) {
  const userId = useSessionScope();
  const enabled =
    Boolean(patientId) && Boolean(medicationId) && userId !== "anonymous";

  return useQuery({
    queryKey: queryKeys.pharmacyInteractionCheck(
      userId,
      patientId,
      medicationId,
    ),
    queryFn: async () => {
      const res = await checkPatientMedicationInteraction(
        patientId,
        medicationId,
      );
      return res.data ?? null;
    },
    enabled,
    retry: false,
  });
}

/**
 * GET /pharmacist/refills — the workspace refill queue.
 *
 * OPS-071 ENVELOPE FIX: the backend returns `{ pharmacy_id, data: [...] }`
 * (server-authoritative, DESC by created_at), NOT a bare array. The old code
 * did `Array.isArray(res.data)` — which is always false for this envelope —
 * so the queue rendered empty even when the server had rows. The array lives
 * one level deeper (`res.data.data`), and anything else is treated as "no
 * rows", never silently reshaped into something the UI invents.
 */
export function usePharmacistRefills(status) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.pharmacistRefills(userId, status ?? "ALL"),
    queryFn: async () => {
      const res = await getRefillRequests(status === "ALL" ? {} : { status });
      return Array.isArray(res?.data?.data) ? res.data.data : [];
    },
    enabled: userId !== "anonymous",
  });
}

/**
 * OPS-062 — pharmacy staff surface. The roster IS the canonical
 * organization membership (OPS-012) — no parallel member store; lifecycle
 * mutations are normal mutations + invalidation (no optimistic updates on
 * authz state).
 */
/**
 * OPS-070 — the pharmacy workspace dashboard.
 *
 * One React Query view over GET /pharmacy/dashboard. The backend computes
 * every number from the actor's pharmacy-scoped tables; this hook only
 * transports it. The query is session-scoped (enabled only for a signed-in
 * user) so an anonymous session never fires a doomed request — the page
 * renders the signed-out state instead of pretending to load data.
 */
export function usePharmacyDashboard() {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.pharmacyDashboard(userId),
    queryFn: async () => {
      const res = await getPharmacyDashboard();
      return res.data ?? res;
    },
    enabled: userId !== "anonymous",
  });
}

/**
 * Pharmacy Phase-1 — GET /pharmacy/connections.
 *
 * The backend returns `{ pharmacy_id, generated_at, data: [...] }` (the same
 * envelope shape as the refill queue): the array lives at `res.data.data` and
 * anything else is treated as "no rows" — never silently reshaped. The rows
 * are a SAFE projection (opaque patient refs, status, timestamps; no PII).
 */
export function usePharmacyConnections(status) {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.pharmacyConnections(userId, status, 1, 100),
    queryFn: async () => {
      // PHR Phase-4: the selector asks for the documented server maximum
      // (limit=100) instead of relying on the silent default window — and the
      // Connected Patients page owns real pagination (useConnectedPatients).
      const res = await listPharmacyConnections({
        ...(status && status !== "ALL" ? { status } : {}),
        limit: 100,
      });
      return Array.isArray(res?.data?.data) ? res.data.data : [];
    },
    enabled: userId !== "anonymous",
  });
}

/* ─────────── QUICK PRESCRIPTION — templates & favorites ─────────── */

/** Normalize the backend `{count, generated_at, data[]}` envelope to an array. */
const unwrapList = (res) =>
  Array.isArray(res?.data?.data) ? res.data.data : [];

/**
 * GET /pharmacist/prescription-templates — this pharmacist's copy-sources.
 *
 * `params` may carry `{search, include_archived, limit}`. The rows are never
 * treated as clinical guidance and never contain patient identity (§53, §55).
 */
export function usePrescriptionTemplates({
  search = "",
  includeArchived = false,
  limit = 100,
} = {}) {
  const userId = useSessionScope();
  const params = {
    search: search || undefined,
    include_archived: includeArchived || undefined,
    limit,
  };
  return useQuery({
    queryKey: queryKeys.prescriptionTemplates(userId, params),
    queryFn: () => listPrescriptionTemplates(params).then(unwrapList),
    enabled: userId !== "anonymous",
    staleTime: 30_000,
  });
}

/** POST /pharmacist/prescription-templates — save a template from the draft. */
export function useCreatePrescriptionTemplate() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPrescriptionTemplate,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescription-templates", userId] }),
  });
}

/** PATCH /pharmacist/prescription-templates/{id} — rename / re-save lines. */
export function useUpdatePrescriptionTemplate() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, data }) => updatePrescriptionTemplate(templateId, data),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescription-templates", userId] }),
  });
}

/** POST .../duplicate — creates a NEW template; the source is untouched (§27). */
export function useDuplicatePrescriptionTemplate() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, data }) => duplicatePrescriptionTemplate(templateId, data),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescription-templates", userId] }),
  });
}

/** POST .../archive — soft delete; history and favorites are never destroyed. */
export function useArchivePrescriptionTemplate() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: archivePrescriptionTemplate,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescription-templates", userId] }),
  });
}

/** POST .../favorite — pin/unpin for one-click reuse. */
export function useSetPrescriptionTemplateFavorite() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, isFavorite }) =>
      setPrescriptionTemplateFavorite(templateId, isFavorite),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "prescription-templates", userId] }),
  });
}

/** POST .../use — usage metadata only; it MUST NOT block or delay the draft. */
export function useMarkPrescriptionTemplateUsed() {
  return useMutation({ mutationFn: markPrescriptionTemplateUsed });
}

/**
 * GET /pharmacist/favorite-medications — the explicit shortcut list (§19).
 * `enabled` lets the create page skip the call entirely until it is needed.
 */
export function useFavoriteMedications({ enabled = true } = {}) {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.favoriteMedications(userId),
    queryFn: () => listFavoriteMedications().then(unwrapList),
    enabled: userId !== "anonymous" && enabled,
    staleTime: 60_000,
  });
}

/** POST /pharmacist/favorite-medications — idempotent star. */
export function useAddFavoriteMedication() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addFavoriteMedication,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "favorite-medications", userId] }),
  });
}

/** DELETE /pharmacist/favorite-medications/{medicationId} */
export function useRemoveFavoriteMedication() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: removeFavoriteMedication,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["pharmacy", "favorite-medications", userId] }),
  });
}

/**
 * PHR Phase-4 — Connected Patients with REAL server-side pagination.
 *
 * The backend envelope is `{ pharmacy_id, generated_at, data: [...], total,
 * page, limit }`: `data` is one page (never the whole dataset), `total` is
 * the truthful size behind the active filter, and the page/limit echoed back
 * are the server's own (never client-side invention). Anything unexpected is
 * normalized to an empty page with total 0 — the UI then shows its honest
 * empty/error state instead of fabricating rows.
 */
export function useConnectedPatients({ status, page = 1, limit = 10 } = {}) {
  const userId = useSessionScope();
  const normalizedStatus = status && status !== "ALL" ? status : undefined;
  return useQuery({
    queryKey: queryKeys.pharmacyConnections(
      userId,
      normalizedStatus,
      page,
      limit,
    ),
    queryFn: async () => {
      const res = await listPharmacyConnections({
        ...(normalizedStatus ? { status: normalizedStatus } : {}),
        page,
        limit,
      });
      const body = res?.data ?? res;
      return {
        items: Array.isArray(body?.data) ? body.data : [],
        total: Number(body?.total ?? 0),
        page: Number(body?.page ?? page),
        limit: Number(body?.limit ?? limit),
        generated_at: body?.generated_at ?? null,
      };
    },
    enabled: userId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/**
 * GET /connection-requests/lookup?code= — validate the patient's short code.
 * A mutation (not a query) on purpose: it is an explicit pharmacist action
 * with server-side rate limiting (5/min) and an audit trail — it must never
 * re-fire on re-render or be cached/replayed by the query layer.
 */
export function useConnectionLookupMutation() {
  return useMutation({
    mutationFn: (code) => lookupConnectionRequest(code),
  });
}

/**
 * POST /connection-requests/{id}/accept|reject — the pharmacy-side decision.
 * Accept is single-use and membership-gated server-side; on success the
 * pharmacy connection list is refetched from the server (authoritative
 * refetch, no optimistic updates on authz-adjacent state).
 */
export function useConnectionDecisionMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ action, id }) => {
      if (action === "accept") return acceptConnectionRequest(id);
      if (action === "reject") return rejectConnectionRequest(id);
      return Promise.reject(new Error("unknown connection action"));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pharmacy", "connections", userId] });
      qc.invalidateQueries({ queryKey: queryKeys.pharmacyDashboard(userId) });
    },
  });
}

/**
 * OPS-080 — the signed-in doctor's professional profile (license +
 * verification state). Verification is READ-ONLY: the only mutation is the
 * profile PATCH (names/license), which never carries verification fields.
 */
export function useDoctorProfile() {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.doctorProfile(userId),
    queryFn: async () => {
      const res = await getDoctorProfile();
      return res.data ?? res;
    },
    enabled: userId !== "anonymous",
  });
}

/**
 * OPS-081 — the doctor's OWN connected patients (server pagination: the
 * params object IS the request; no client-side filtering against a partial
 * response). An anonymous session never fires the request.
 */
export function useDoctorPatients(params = { page: 1, limit: 20 }) {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.doctorPatients(userId, params),
    queryFn: async () => {
      const res = await getDoctorPatients(params);
      return res.data ?? res;
    },
    enabled: userId !== "anonymous",
  });
}

/** OPS-081 — one patient's policy-decided overview (L0 + relationship + L1). */
export function useDoctorPatientOverview(patientId) {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.doctorPatientOverview(userId, patientId),
    queryFn: async () => {
      const res = await getDoctorPatientOverview(patientId);
      return res.data ?? res;
    },
    enabled: userId !== "anonymous" && Boolean(patientId),
  });
}

/**
 * OPS-082 — the doctor's OWN care threads. The scope is ENTIRELY
 * server-derived (type=doctor_patient + the live doctor connection / thread
 * customer) — the client only narrows with the contracted `type` filter.
 */
export function useDoctorThreads(params = { type: "doctor_patient", page: 1, limit: 20 }) {
  return useSupportTickets(params);
}

/**
 * OPS-082 — open (or return) the care thread with one connected patient.
 * The Idempotency-Key is generated per LOGICAL open attempt and kept until
 * the attempt settles (retry reuses the SAME key — exactly-once semantics);
 * a NEW logical open gets a NEW key. Never persisted anywhere.
 */
export function useOpenDoctorThread() {
  const queryClient = useQueryClient();
  const viewerId = useSessionScope();

  return useMutation({
    mutationFn: ({ payload, idempotencyKey }) =>
      openDoctorThread(payload, idempotencyKey).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["doctor", "threads", viewerId],
      });
      queryClient.invalidateQueries({
        queryKey: ["support", "tickets", viewerId],
      });
    },
  });
}

/** OPS-090 — admin article list (server-side filters + pagination only). */
export function useAdminArticles(params = {}) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminArticles(viewerId, params),
    queryFn: async () => (await listAdminArticles(params)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

/** OPS-090 — one assembled article (links + sources + lifecycle state). */
export function useAdminArticle(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminArticle(viewerId, id),
    queryFn: async () => (await getAdminArticle(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

/** OPS-090 — the article's audit trail (read-only, existing audit rows). */
export function useAdminArticleAudit(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminArticleAudit(viewerId, id),
    queryFn: async () => (await getAdminArticleAudit(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

/** OPS-090 — topic/tag options for the editor pickers (small admin lists). */
export function useAdminTopics() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminTopics(viewerId),
    queryFn: async () => (await listAdminTopics()).data,
    enabled: viewerId !== "anonymous",
  });
}

export function useAdminTags() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminTags(viewerId),
    queryFn: async () => (await listAdminTags()).data,
    enabled: viewerId !== "anonymous",
  });
}

function useContentArticleInvalidation(viewerId, id) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.contentAdminArticle(viewerId, id),
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.contentAdminArticleAudit(viewerId, id),
    });
    queryClient.invalidateQueries({
      queryKey: ["content", "admin", "articles", viewerId],
    });
  };
}

// ---------------------------------------------------------------------------
// OPS-091 — taxonomy admin hooks. Lists are plain queries; mutations always
// invalidate the affected list (and the topics list also feeds the article
// editor pickers + list filter, so those queries are invalidated too).
// The taxonomy/limits query is displayed verbatim — it documents the rule
// DSL budgets the backend enforces (no client-side re-derivation).
// ---------------------------------------------------------------------------

/** OPS-091 — taxonomy/limits (display-only; the backend owns the numbers). */
export function useAdminTaxonomyLimits() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminTaxonomyLimits(viewerId),
    queryFn: async () => (await getAdminTaxonomyLimits()).data,
    enabled: viewerId !== "anonymous",
  });
}

export function useAdminHealthGoals() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminHealthGoals(viewerId),
    queryFn: async () => (await listAdminHealthGoals()).data,
    enabled: viewerId !== "anonymous",
  });
}

export function useAdminTreatmentStages() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminTreatmentStages(viewerId),
    queryFn: async () => (await listAdminTreatmentStages()).data,
    enabled: viewerId !== "anonymous",
  });
}

function useTaxonomyMutation(mutationFn, { topics = false } = {}) {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  const onSuccess = () => {
    queryClient.invalidateQueries({
      queryKey: ["content", "admin", "topics", viewerId],
    });
    queryClient.invalidateQueries({
      queryKey: ["content", "admin", "tags", viewerId],
    });
    if (topics) {
      // topic edits feed the article list filter and editor pickers too
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "articles", viewerId],
      });
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "article", viewerId],
      });
    }
  };
  return useMutation({ mutationFn, onSuccess });
}

/** OPS-091 — create topic (CreateTopicDto). */
export function useCreateAdminTopic() {
  return useTaxonomyMutation((dto) =>
    createAdminTopic(dto).then((r) => r.data),
  );
}

/** OPS-091 — update topic (UpdateTopicDto; slug is not updatable). */
export function useUpdateAdminTopic() {
  return useTaxonomyMutation(
    ({ id, ...dto }) => updateAdminTopic(id, dto).then((r) => r.data),
    { topics: true },
  );
}

/**
 * OPS-091 — delete topic. The server may REFUSE ({deleted:false,reason});
 * that refusal is returned to the caller and shown, and the list is
 * refetched so the UI always mirrors the server's decision.
 */
export function useDeleteAdminTopic() {
  return useTaxonomyMutation(({ id }) =>
    deleteAdminTopic(id).then((r) => r.data),
  );
}

/** OPS-091 — create tag (CreateTagDto). */
export function useCreateAdminTag() {
  return useTaxonomyMutation((dto) => createAdminTag(dto).then((r) => r.data));
}

/** OPS-091 — create health goal (CreateGoalDto). */
export function useCreateAdminHealthGoal() {
  return useTaxonomyMutation((dto) =>
    createAdminHealthGoal(dto).then((r) => r.data),
  );
}

/** OPS-091 — create treatment stage (CreateStageDto). */
export function useCreateAdminTreatmentStage() {
  return useTaxonomyMutation((dto) =>
    createAdminTreatmentStage(dto).then((r) => r.data),
  );
}

/** OPS-100 — per-channel delivery truth (provider config + outcome counts). */
export function useNotificationChannelStatus() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.notificationChannelStatus(viewerId),
    queryFn: async () => (await getNotificationChannelStatus()).data,
    enabled: viewerId !== "anonymous",
  });
}

// ---------------------------------------------------------------------------
// OPS-092 — segment / journey / campaign hooks. Same invariants as OPS-090:
// server pagination, no optimistic lifecycle, estimates and analytics are
// displayed exactly as the backend returns them (never recomputed).
// ---------------------------------------------------------------------------

export function useAdminSegments(params = {}) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminSegments(viewerId, params),
    queryFn: async () => (await listAdminSegments(params)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

export function useAdminSegment(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminSegment(viewerId, id),
    queryFn: async () => (await getAdminSegment(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

export function useUpsertAdminSegment() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto) => upsertAdminSegment(dto).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "segments", viewerId],
      });
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "segment", viewerId],
      });
    },
  });
}

export function useEstimateAdminSegment(id) {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => estimateAdminSegment(id).then((r) => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.contentAdminSegment(viewerId, id),
      }),
  });
}

export function useDeleteAdminSegment() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => deleteAdminSegment(id).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "segments", viewerId],
      });
    },
  });
}

export function useAdminJourneys() {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminJourneys(viewerId),
    queryFn: async () => (await listAdminJourneys()).data,
    enabled: viewerId !== "anonymous",
  });
}

export function useAdminJourney(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminJourney(viewerId, id),
    queryFn: async () => (await getAdminJourney(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

function useJourneyInvalidation(viewerId, id) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.contentAdminJourney(viewerId, id),
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.contentAdminJourneys(viewerId),
    });
  };
}

export function useCreateAdminJourney() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto) => createAdminJourney(dto).then((r) => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.contentAdminJourneys(viewerId),
      }),
  });
}

export function useAddAdminJourneyStep(id) {
  const invalidate = useJourneyInvalidation(useSessionScope(), id);
  return useMutation({
    mutationFn: (dto) => addAdminJourneyStep(id, dto).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

/** Publish is server-gated (≥1 step); the refusal is surfaced, never optimistic. */
export function usePublishAdminJourney(id) {
  const invalidate = useJourneyInvalidation(useSessionScope(), id);
  return useMutation({
    mutationFn: () => publishAdminJourney(id).then((r) => r.data),
    onSuccess: () => invalidate(),
    onError: () => invalidate(),
  });
}

export function useAdminCampaigns(params = {}) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminCampaigns(viewerId, params),
    queryFn: async () => (await listAdminCampaigns(params)).data,
    enabled: viewerId !== "anonymous",
    placeholderData: (previous) => previous,
  });
}

export function useAdminCampaign(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminCampaign(viewerId, id),
    queryFn: async () => (await getAdminCampaign(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

export function useAdminCampaignAnalytics(id) {
  const viewerId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.contentAdminCampaignAnalytics(viewerId, id),
    queryFn: async () => (await getAdminCampaignAnalytics(id)).data,
    enabled: viewerId !== "anonymous" && Boolean(id),
  });
}

export function useCreateAdminCampaign() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto) => createAdminCampaign(dto).then((r) => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "campaigns", viewerId],
      }),
  });
}

export function useChangeAdminCampaignStatus(id) {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.contentAdminCampaign(viewerId, id),
    });
    queryClient.invalidateQueries({
      queryKey: ["content", "admin", "campaigns", viewerId],
    });
  };
  return useMutation({
    mutationFn: (payload) =>
      changeAdminCampaignStatus(id, payload).then((r) => r.data),
    onSuccess: invalidate,
    onError: invalidate, // reflect the authoritative state after a refusal
  });
}

export function useScheduleAdminCampaign(id) {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto) => scheduleAdminCampaign(id, dto).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.contentAdminCampaign(viewerId, id),
      });
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "campaigns", viewerId],
      });
    },
  });
}

export function useRunAdminCampaignActivation() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runAdminCampaignActivation().then((r) => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "campaigns", viewerId],
      }),
  });
}

/** OPS-090 — create (DTO-exact). Refetches the list after success. */
export function useCreateAdminArticle() {
  const viewerId = useSessionScope();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto) => createAdminArticle(dto).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["content", "admin", "articles", viewerId],
      });
    },
  });
}

/** OPS-090 — save (UpdateArticleDto). Authoritative refetch after success. */
export function useUpdateAdminArticle(id) {
  const viewerId = useSessionScope();
  const invalidate = useContentArticleInvalidation(viewerId, id);
  return useMutation({
    mutationFn: (dto) => updateAdminArticle(id, dto).then((r) => r.data),
    onSuccess: () => invalidate(),
  });
}

/**
 * OPS-090 — lifecycle transitions are NEVER optimistic: mutate → authoritative
 * refetch → render. No automatic retry (a 409/invalid transition is surfaced
 * as-is and the article is refetched so the UI shows the SERVER's state).
 */
export function useChangeAdminArticleStatus(id) {
  const viewerId = useSessionScope();
  const invalidate = useContentArticleInvalidation(viewerId, id);
  return useMutation({
    mutationFn: (payload) =>
      changeAdminArticleStatus(id, payload).then((r) => r.data),
    onSuccess: () => invalidate(),
    onError: () => invalidate(), // reflect the authoritative state after a refusal too
  });
}

/** OPS-090 — scheduling (ScheduleArticleDto), same non-optimistic rule. */
export function useScheduleAdminArticle(id) {
  const viewerId = useSessionScope();
  const invalidate = useContentArticleInvalidation(viewerId, id);
  return useMutation({
    mutationFn: (payload) =>
      scheduleAdminArticle(id, payload).then((r) => r.data),
    onSuccess: () => invalidate(),
    onError: () => invalidate(),
  });
}

/** OPS-090 — dry-run the publish gate (no state change, result shown only). */
export function useAdminArticleQualityGate(id) {
  return useMutation({
    mutationFn: () => runAdminArticleQualityGate(id).then((r) => r.data),
  });
}

/** OPS-080 — profile save (names/license); rollback on failure. */
export function useDoctorProfileMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateDoctorProfile,
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.doctorProfile(userId) }),
      qc.invalidateQueries({ queryKey: ["public-professional", "me", userId] }),
    ]),
  });
}

/**
 * OPS-072 — the REAL branch surface (GET /pharmacy/branch/by-pharmacy/{id}).
 * Read-only by contract: branch creation is owner-only on the backend and
 * deliberately has no fake UI here. Disabled until a real pharmacy_id exists
 * (no doomed requests for pharmacy-less sessions).
 */
export function usePharmacyBranches(pharmacyId) {
  const userId = useSessionScope();
  return useQuery({
    queryKey: queryKeys.pharmacyBranches(userId, pharmacyId ?? "none"),
    queryFn: async () => {
      const res = await listBranches(pharmacyId);
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: userId !== "anonymous" && Boolean(pharmacyId),
  });
}

export function usePharmacyStaffRoster() {
  const userId = useSessionScope();
  return useQuery({
    queryKey: ["pharmacy", "staff", userId],
    queryFn: async () => {
      const res = await getPharmacyStaffRoster();
      return res.data ?? res;
    },
    enabled: userId !== "anonymous",
  });
}

function useInvalidateStaffRoster() {
  const userId = useSessionScope();
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["pharmacy", "staff", userId] });
}

// PHR Phase-3 (§24): the roster is invalidated on SETTLED — after a 409
// (someone else acted first) the UI must show the fresh server state, not
// just the conflict message.
export function useStaffInviteMutation() {
  const invalidate = useInvalidateStaffRoster();
  return useMutation({
    mutationFn: invitePharmacyStaff,
    onSettled: () => invalidate(),
  });
}

export function useStaffRevokeInviteMutation() {
  const invalidate = useInvalidateStaffRoster();
  return useMutation({
    mutationFn: ({ inviteId }) => revokeStaffInvite(inviteId),
    onSettled: () => invalidate(),
  });
}

export function useStaffAcceptInviteMutation() {
  return useMutation({ mutationFn: acceptStaffInvite });
}

export function useStaffStatusMutation() {
  const invalidate = useInvalidateStaffRoster();
  return useMutation({
    mutationFn: ({ memberId, status }) => setStaffMemberStatus({ memberId, status }),
    onSettled: () => invalidate(),
  });
}

export function useStaffRemoveMutation() {
  const invalidate = useInvalidateStaffRoster();
  return useMutation({
    mutationFn: ({ memberId }) => removeStaffMember({ memberId }),
    onSettled: () => invalidate(),
  });
}

/** GET /pharmacist/profile/me */
export function usePharmacistProfile() {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.pharmacistProfile(userId),
    queryFn: async () => (await getPharmacistProfile()).data ?? {},
    enabled: userId !== "anonymous",
  });
}

/**
 * PHR Phase-3 — GET /pharmacy/me: the actor's CURRENT pharmacy with
 * SERVER-DERIVED scope. The old useMyPharmacies (first row of the open
 * search list GET /pharmacy) was mis-scoped: that list is global, so row #1
 * could be ANOTHER organization's pharmacy. A 404 resolves to `null` —
 * the documented "no pharmacy linked yet" state, never an error toast.
 */
export function useMyPharmacy() {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.myPharmacy(userId),
    queryFn: async () => {
      try {
        const res = await getMyPharmacy();
        return res.data ?? res;
      } catch (err) {
        if (err?.status === 404) return null;
        throw err;
      }
    },
    enabled: userId !== "anonymous",
  });
}

/**
 * Refill lifecycle mutations (approve/reject/fulfill) — OPS-071.
 *
 * CONSERVATIVE BY POLICY: pending → mutate → AUTHORITATIVE refetch. No
 * optimistic updates anywhere in this flow, because a refill transition is a
 * server-arbitrated workflow state machine (OPS-060): the server can reject
 * the move (409 REFILL_CHANGED when a colleague acted first, 400
 * REFILL_REJECT_REASON_REQUIRED) and an optimistic local rewrite would show a
 * success that never happened. The backend response is the only truth the UI
 * renders after each action.
 *
 * After a successful transition BOTH views that count refills are invalidated
 * and refetched: the queue itself AND the OPS-070 dashboard aggregates, so
 * the numbers on the dashboard can never drift from the queue that changed
 * them.
 */
export function useRefillLifecycleMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ action, id, reason }) => {
      if (action === "approve") return approveRefill(id, reason);
      if (action === "reject") return rejectRefill(id, reason);
      if (action === "fulfill") return fulfillRefill(id, reason);
      return Promise.reject(new Error("unknown refill action"));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pharmacy", "refills", userId] });
      qc.invalidateQueries({ queryKey: queryKeys.pharmacyDashboard(userId) });
    },
  });
}

/** POST /pharmacist/refills/detect (create-side refill need detection) */
export function useRefillDetectMutation() {
  return useMutation({
    mutationFn: (data) => detectRefillNeeds(data),
  });
}

/** PATCH /pharmacist/profile/me — invalidates the profile cache on success */
export function useUpdatePharmacistProfileMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data) => updatePharmacistProfile(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.pharmacistProfile(userId) });
    },
  });
}
