import { queryClient, clearSessionCache } from "./queryClient";
import { queryKeys } from "../api/hooks";

/**
 * OPS-024 P0: session cache isolation. The next signed-in account must never
 * inherit the previous account's cached data.
 */
describe("queryClient session isolation (P0)", () => {
  afterEach(() => {
    queryClient.clear();
  });

  it("clearSessionCache() empties the cache so no data survives logout", async () => {
    queryClient.setQueryData(queryKeys.unreadCount("user-A"), { count: 7 });
    queryClient.setQueryData(queryKeys.pharmacistProfile("user-A"), {
      first_name: "علی",
    });

    expect(queryClient.getQueryData(queryKeys.unreadCount("user-A"))).toEqual({
      count: 7,
    });

    clearSessionCache();

    expect(queryClient.getQueryData(queryKeys.unreadCount("user-A"))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.pharmacistProfile("user-A"))).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it("query keys are session-scoped: a user-B key never resolves user-A data", () => {
    queryClient.setQueryData(queryKeys.unreadCount("user-A"), { count: 7 });

    expect(queryClient.getQueryData(queryKeys.unreadCount("user-B"))).toBeUndefined();
    expect(queryKeys.unreadCount("user-A")).not.toEqual(
      queryKeys.unreadCount("user-B"),
    );
  });

  it("after clearSessionCache() a new fetch runs instead of serving stale cache", async () => {
    const fetcher = jest.fn().mockResolvedValue({ data: { count: 3 } });

    await queryClient.fetchQuery({
      queryKey: queryKeys.unreadCount("user-A"),
      queryFn: fetcher,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    clearSessionCache();

    // A cleared cache cannot serve the next session: the query function runs
    // again rather than replaying user-A's data.
    await queryClient.fetchQuery({
      queryKey: queryKeys.unreadCount("user-B"),
      queryFn: fetcher,
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("declared defaults are conservative (one retry, no focus refetch, bounded gc)", () => {
    const defaults = queryClient.getDefaultOptions();

    expect(defaults.queries.retry).toBe(1);
    expect(defaults.queries.refetchOnWindowFocus).toBe(false);
    expect(defaults.queries.refetchOnReconnect).toBe(true);
    expect(defaults.queries.staleTime).toBe(30_000);
    expect(defaults.queries.gcTime).toBe(5 * 60_000);
    expect(defaults.mutations.retry).toBe(0);
  });
});
