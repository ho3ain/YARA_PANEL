import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../context/AuthContext";
import {
  searchPharmacistPrescriptions,
  detectRefillNeeds,
} from "./prescriptionApi";
import {
  getRefillRequests,
  approveRefill,
  rejectRefill,
  fulfillRefill,
} from "./refillApi";
import {
  getPharmacistProfile,
  updatePharmacistProfile,
} from "./userProfileApi";
import { listPharmacies } from "./pharmacyApi";
import { getUnreadCount } from "./notificationApi";
import { listContentArticles } from "./contentApi";
import { listSupportTickets, listSupportCategories } from "./supportApi";
import {
  getAdminOverview,
  listAdminUsers,
  getAdminUser,
  getAdminUserHealth,
  listAdminAudit,
  listAdminOrganizations,
  listAdminPharmacies,
  listAdminDoctors,
  getAdminVerificationQueue,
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
  pharmacistProfile: (userId) => ["pharmacy", "profile", userId],
  myPharmacies: (userId) => ["pharmacy", "orgs", userId],
  adminOverview: (userId, range) => ["admin", "overview", userId, range],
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
  adminRoster: (viewerId, kind, filters) => [
    "admin",
    "roster",
    kind,
    viewerId,
    filters,
  ],
  adminVerifications: (viewerId, status) => [
    "admin",
    "verifications",
    viewerId,
    status,
  ],
};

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

/** OPS-032 — GET /admin/users/{id}: L0/L1 detail (no clinical fields at all). */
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

/** OPS-034 — GET /admin/verifications?status=… (default PENDING). */
export function useAdminVerificationQueue(status = "PENDING") {
  const viewerId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.adminVerifications(viewerId, status),
    queryFn: async () =>
      (await getAdminVerificationQueue({ status: status || undefined })).data,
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

/** GET /pharmacist/refills — the workspace refill queue */
export function usePharmacistRefills(status) {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.pharmacistRefills(userId, status ?? "ALL"),
    queryFn: async () => {
      const res = await getRefillRequests(status === "ALL" ? {} : { status });
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: userId !== "anonymous",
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

/** GET /pharmacy (the caller's org list comes from the same surface today) */
export function useMyPharmacies() {
  const userId = useSessionScope();

  return useQuery({
    queryKey: queryKeys.myPharmacies(userId),
    queryFn: async () => {
      const res = await listPharmacies();
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: userId !== "anonymous",
  });
}

/**
 * Refill lifecycle mutations (approve/reject/fulfill): NO optimistic updates
 * — these are workflow state transitions (OPS-008 atomic transitions on the
 * backend), so the panel uses normal mutation + invalidation/refetch.
 */
export function useRefillLifecycleMutation() {
  const userId = useSessionScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ action, id, note }) => {
      if (action === "approve") return approveRefill(id, note);
      if (action === "reject") return rejectRefill(id, note);
      if (action === "fulfill") return fulfillRefill(id, note);
      return Promise.reject(new Error("unknown refill action"));
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["pharmacy", "refills", userId],
      });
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
