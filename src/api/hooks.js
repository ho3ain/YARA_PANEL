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
import { getAdminOverview, listAdminUsers } from "./adminApi";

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
