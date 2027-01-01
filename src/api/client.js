import axios from "axios";

import { captureApiError } from "./diagnostics";
import { API_URL } from "../config/env";
import { clearSessionCache } from "../app/queryClient";
import { ENDPOINTS } from "./endpoints";

/**
 * The ONE API client of the Operations Panel (OPS-022).
 *
 * - baseURL comes from VITE_API_URL (with the former REACT_APP_API_URL kept
 *   as a migration alias in src/config/env.js; no hard-coded backend URL).
 * - every request carries a correlation id (X-Request-Id) that the backend
 *   echoes back in error envelopes and audit trails.
 * - on a 401 the client refreshes EXACTLY ONCE (single-flight: concurrent
 *   401s share one refresh call), retries the original request once, and on
 *   refresh failure clears the session and returns to /login. A retried
 *   request that 401s again is rejected — a refresh loop is impossible.
 * - errors are normalized to the backend envelope contract:
 *   { code, status, message, correlation_id, path }.
 */
const REQUEST_TIMEOUT_MS = 15000;

export const AUTH_PATHS = new Set([
  "/auth/login",
  "/auth/refresh",
  "/auth/panel/login",
  "/auth/panel/refresh",
  "/auth/register/patient",
  "/auth/register/pharmacist",
  "/auth/logout",
  // Public reset completion. A 401 here must not start the session-refresh flow.
  "/auth/password/reset",
]);

export function readSessionTokens() {
  return {
    accessToken: localStorage.getItem("access_token"),
    refreshToken: localStorage.getItem("refresh_token"),
  };
}

export function clearSessionTokens() {
  // Only legitimate session state is cleared — nothing else lives here.
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

/** Explicit suspension: clear session, persist a truthful notice, no refresh. */
export function accountSuspended() {
  clearSessionTokens();
  try {
    sessionStorage.setItem(
      "yara_auth_notice",
      "حساب کاربری شما تعلیق شده است؛ برای پیگیری با پشتیبانی تماس بگیرید.",
    );
  } catch {
    // Storage may be unavailable; redirect still happens.
  }
  sessionExpired();
}

/** Session-expiry exit: clear session state and return to login (once). */
let redirectingToLogin = false;
export function sessionExpired() {
  clearSessionTokens();
  // A refresh failure is also a session boundary: cached business data must
  // not survive into the next account after the redirect to /login.
  clearSessionCache();
  if (!redirectingToLogin) {
    redirectingToLogin = true;
    window.location.assign("/login");
  }
}

/** Test seam: allows the redirect latch to reset between tests. */
export function resetRedirectLatch() {
  redirectingToLogin = false;
}

/** Parse the backend error envelope into one predictable shape (idempotent). */
export function normalizeApiError(error) {
  // Already normalized? Keep the first normalization stable.
  if (error && typeof error === "object" && error.raw !== undefined) {
    return error;
  }

  const data = error?.response?.data;
  const correlationHeader = error?.response?.headers?.["x-request-id"];

  return {
    code: data?.code ?? data?.error_code ?? null,
    status: error?.response?.status ?? null,
    message: data?.message ?? error?.message ?? "خطای ناشناخته",
    details: data?.details ?? undefined,
    correlation_id: data?.correlation_id ?? correlationHeader ?? null,
    path: data?.path ?? null,
    raw: error,
  };
}

function createApiClient() {
  const baseURL = API_URL;

  if (!baseURL) {
    throw new Error(
      "VITE_API_URL تنظیم نشده است — پنل بدون آدرس API واقعی بالا نمی‌آید (فایل .env.example را ببینید).",
    );
  }

  const client = axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
  });

  client.interceptors.request.use((config) => {
    const { accessToken } = readSessionTokens();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    config.headers["X-Request-Id"] =
      config.headers["X-Request-Id"] || generateCorrelationId();
    return config;
  });

  let refreshInFlight = null;

  async function refreshAccessToken() {
    const { refreshToken } = readSessionTokens();
    if (!refreshToken) return null;

    // Use the Panel audience explicitly. The response interceptor skips
    // refresh for AUTH_PATHS, so this cannot recurse; the backend also checks
    // the current DB role before rotating the token.
    const panelRefreshEndpoint = ENDPOINTS.auth.panelRefresh;
    const res = await api.post(panelRefreshEndpoint.path, {
      refresh_token: refreshToken,
    });

    const next = res.data?.access_token
      ? { access_token: res.data.access_token, refresh_token: res.data.refresh_token }
      : null;

    if (next) {
      if (next.access_token) localStorage.setItem("access_token", next.access_token);
      if (next.refresh_token) localStorage.setItem("refresh_token", next.refresh_token);
    }
    return next;
  }

  client.interceptors.response.use(
    (res) => res,
    async (error) => {
      const originalRequest = error.config;
      const status = error.response?.status;
      const path = originalRequest?.url ?? "";

      const isAuthFlow = AUTH_PATHS.has(path);
      const body = error.response?.data;
      const suspensionCode =
        body?.code === "AUTH.ACCOUNT_SUSPENDED" ||
        body?.code === "ACCOUNT_SUSPENDED" ||
        String(body?.message ?? "").includes("ACCOUNT_SUSPENDED");

      if (status === 401 && suspensionCode && !isAuthFlow) {
        accountSuspended();
        return Promise.reject(normalizeApiError(error));
      }

      if (status !== 401 || isAuthFlow || !originalRequest || originalRequest._retried) {
        // No refresh for: non-401s, the auth flow itself (a 401 on
        // login/register means WRONG CREDENTIALS — it must surface as a plain
        // rejection, never a redirect), and a retry that failed again.
        if (status === 401 && !isAuthFlow && originalRequest?._retried) {
          // The refreshed token was ALSO rejected: the session is truly dead.
          clearSessionTokens();
          sessionExpired();
        }
        // OPS-124.6: unexpected API outcomes (5xx, network failure) become
        // diagnostic events carrying the backend X-Request-Id. Expected 4xx
        // flows stay user-facing errors, not telemetry.
        const normalized = normalizeApiError(error);
        if (status === undefined || status >= 500) {
          captureApiError(normalized, { action: path || undefined });
        }
        return Promise.reject(normalized);
      }

      originalRequest._retried = true;

      try {
        // Single-flight: concurrent 401s share ONE refresh call.
        if (!refreshInFlight) {
          refreshInFlight = refreshAccessToken().finally(() => {
            refreshInFlight = null;
          });
        }
        const tokens = await refreshInFlight;

        if (!tokens?.access_token) {
          sessionExpired();
          return Promise.reject(normalizeApiError(error));
        }

        originalRequest.headers.Authorization = `Bearer ${tokens.access_token}`;
        return client(originalRequest);
      } catch (refreshError) {
        sessionExpired();
        return Promise.reject(normalizeApiError(refreshError));
      }
    },
  );

  return client;
}

function generateCorrelationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const api = createApiClient();
export default api;
