/**
 * API client contract tests (OPS-022): refresh exactly once, retry once,
 * no loop, single-flight refresh, session cleanup + login redirect on refresh
 * failure, envelope normalization. Network is mocked at the axios adapter
 * boundary — the client's BEHAVIOR is the feature under test.
 */
import api, {
  clearSessionTokens,
  readSessionTokens,
  resetRedirectLatch,
  sessionExpired,
  normalizeApiError,
} from "../client";
import { ENDPOINTS } from "../endpoints";
import { queryClient } from "../../app/queryClient";

let transport;
const originalLocation = window.location;

describe("API client (session + refresh contract)", () => {
  beforeEach(() => {
    localStorage.clear();
    resetRedirectLatch();
    jest.restoreAllMocks();
    clearSessionTokens();
    // jsdom's Location is read-only — replace the whole object for spying.
    delete window.location;
    window.location = { assign: jest.fn(), href: originalLocation.href };

    transport = jest.fn();
    // Swap the adapter: all requests flow through our mock transport.
    api.defaults.adapter = async (config) => {
      const res = await transport(config);
      return typeof res === "object" && res !== null && "status" in res
        ? res
        : { status: 200, data: res ?? {}, config };
    };
  });

  it("carries the session token and a correlation id on every request", async () => {
    localStorage.setItem("access_token", "tok-1");
    transport.mockResolvedValue({ status: 200, data: {} });

    await api.get(ENDPOINTS.auth.panelMe.path);

    const config = transport.mock.calls[0][0];
    expect(config.headers.Authorization).toBe("Bearer tok-1");
    expect(config.headers["X-Request-Id"]).toMatch(/[a-z0-9-]{10,}/);
  });

  it("401 → refresh exactly once → original request retried with the new token", async () => {
    localStorage.setItem("access_token", "expired");
    localStorage.setItem("refresh_token", "refresh-1");

    transport.mockImplementation(async (config) => {
      if (config.url === "/auth/panel/refresh") {
        return {
          status: 200,
          data: { access_token: "new-access", refresh_token: "new-refresh" },
        };
      }
      if (config.headers.Authorization === "Bearer expired") {
        throw Object.assign(new Error("401"), {
          config,
          response: { status: 401, data: { code: "UNAUTHORIZED", message: "expired" } },
        });
      }
      return { status: 200, data: { ok: true } };
    });

    const res = await api.get("/notifications/unread-count");

    expect(res.data).toEqual({ ok: true });
    expect(localStorage.getItem("access_token")).toBe("new-access");
    expect(localStorage.getItem("refresh_token")).toBe("new-refresh");
    const refreshCalls = transport.mock.calls.filter(
      ([c]) => c.url === "/auth/panel/refresh",
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("concurrent 401s share ONE refresh call (no refresh storm)", async () => {
    localStorage.setItem("access_token", "expired");
    localStorage.setItem("refresh_token", "refresh-1");

    transport.mockImplementation(async (config) => {
      if (config.url === "/auth/panel/refresh") {
        return { status: 200, data: { access_token: "new-access" } };
      }
      if (config.headers.Authorization !== "Bearer new-access") {
        throw Object.assign(new Error("401"), {
          config,
          response: { status: 401, data: {} },
        });
      }
      return { status: 200, data: { ok: true } };
    });

    await Promise.all([
      api.get("/notifications/unread-count"),
      api.get("/notifications/unread-count"),
      api.get("/notifications/unread-count"),
    ]);

    const refreshCalls = transport.mock.calls.filter(
      ([c]) => c.url === "/auth/panel/refresh",
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("refresh failure → session cleared, redirected to /login, error normalized", async () => {
    localStorage.setItem("access_token", "expired");
    localStorage.setItem("refresh_token", "dead");

    transport.mockImplementation(async (config) => {
      if (config.url === "/auth/panel/refresh") {
        throw Object.assign(new Error("401"), {
          config,
          response: { status: 401, data: { code: "UNAUTHORIZED" } },
        });
      }
      throw Object.assign(new Error("401"), {
        config,
        response: { status: 401, data: {} },
      });
    });

    const error = await api.get("/notifications/unread-count").catch((e) => e);

    expect(error.code).toBe("UNAUTHORIZED");
    expect(readSessionTokens().accessToken).toBeNull();
    expect(readSessionTokens().refreshToken).toBeNull();
    expect(window.location.assign).toHaveBeenCalledWith("/login");
  });

  it("a retried request that 401s again does NOT loop (rejected, session cleared)", async () => {
    localStorage.setItem("access_token", "expired");
    localStorage.setItem("refresh_token", "refresh-1");

    transport.mockImplementation(async (config) => {
      if (config.url === "/auth/panel/refresh") {
        return { status: 200, data: { access_token: "still-bad" } };
      }
      throw Object.assign(new Error("401"), {
        config,
        response: { status: 401, data: {} },
      });
    });

    const error = await api.get("/notifications/unread-count").catch((e) => e);

    expect(error.status).toBe(401);
    const dataCalls = transport.mock.calls.filter(
      ([c]) => c.url === "/notifications/unread-count",
    );
    // original + exactly one retry — never a third attempt
    expect(dataCalls).toHaveLength(2);
    const refreshCalls = transport.mock.calls.filter(([c]) => c.url === "/auth/panel/refresh");
    expect(refreshCalls).toHaveLength(1);
    expect(window.location.assign).toHaveBeenCalledWith("/login");
  });

  it("Panel role denial stays a plain 403 and never starts a refresh loop", async () => {
    transport.mockImplementation(async (config) => {
      throw Object.assign(new Error("403"), {
        config,
        response: {
          status: 403,
          data: {
            code: "AUTH.PANEL_ROLE_NOT_ALLOWED",
            message: "Not allowed for this Panel audience",
          },
        },
      });
    });

    const error = await api
      .post(ENDPOINTS.auth.panelLogin.path, {})
      .catch((e) => e);

    expect(error).toMatchObject({
      code: "AUTH.PANEL_ROLE_NOT_ALLOWED",
      status: 403,
    });
    expect(
      transport.mock.calls.filter(([c]) => c.url === ENDPOINTS.auth.panelRefresh.path),
    ).toHaveLength(0);
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it("login itself never triggers the refresh flow (401 → plain rejection)", async () => {
    transport.mockImplementation(async () => {
      throw Object.assign(new Error("401"), {
        config: { url: "/auth/panel/login", headers: {} },
        response: {
          status: 401,
          data: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
        },
      });
    });

    const error = await api.post("/auth/panel/login", {}).catch((e) => e);

    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(error.message).toBe("Invalid email or password");
    const refreshCalls = transport.mock.calls.filter(([c]) => c.url === "/auth/panel/refresh");
    expect(refreshCalls).toHaveLength(0);
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it("sessionExpired is idempotent and clears cached account data", () => {
    queryClient.setQueryData(["private-account-data"], { secret: true });

    sessionExpired();
    sessionExpired();

    expect(queryClient.getQueryData(["private-account-data"])).toBeUndefined();
    expect(window.location.assign).toHaveBeenCalledTimes(1);
  });

  afterAll(() => {
    window.location = originalLocation;
  });

  it("normalizeApiError surfaces the backend envelope fields", () => {
    const normalized = normalizeApiError(
      Object.assign(new Error("req failed"), {
        response: {
          status: 403,
          headers: { "x-request-id": "corr-9" },
          data: {
            code: "PERMISSION_DENIED",
            message: "forbidden",
            correlation_id: "corr-9",
            path: "/admin/users",
          },
        },
      }),
    );

    expect(normalized).toMatchObject({
      code: "PERMISSION_DENIED",
      status: 403,
      message: "forbidden",
      correlation_id: "corr-9",
      path: "/admin/users",
    });
  });
});
