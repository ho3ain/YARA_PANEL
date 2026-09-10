import { QueryClient } from "@tanstack/react-query";

/**
 * THE QueryClient of the Operations Panel (OPS-024) — conservative policy:
 * one retry, refetch on reconnect, short staleness, bounded garbage-collection.
 * No aggressive polling: the panel reflects reality, it does not simulate it.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    },
    mutations: {
      retry: 0, // mutations are never blindly retried — the user decides
    },
  },
});

/**
 * P0 privacy requirement (OPS-024): the next account must never inherit the
 * previous account's cache. Called by AuthContext.logout().
 */
export function clearSessionCache() {
  queryClient.clear();
}
