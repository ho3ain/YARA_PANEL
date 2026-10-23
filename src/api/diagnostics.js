/**
 * OPS-124.6 / OPS-124.18 — the ONE panel diagnostics layer.
 *
 * Purpose: when a bug happens, an engineer can start from a diagnostic
 * EVENT — route/page, action, HTTP status, the backend errorCode, and above
 * all the backend X-Request-Id (this layer calls it requestId, matching the
 * header) — and grep the backend structured logs for exactly that id.
 *
 * Deliberate design limits (roadmap §124.18 — no fake telemetry):
 *   - there is NO /logs endpoint and NO third-party collector configured in
 *     this repository, so events go to a bounded in-memory ring buffer
 *     (last 50) and, in development, to the console;
 *   - only ACTIONABLE failures are captured: render crashes, global JS
 *     errors, unhandled rejections, and API outcomes of 5xx or network
 *     failure. Expected 4xx flows (a 403 the user can see) are not events;
 *   - the request body, response body, Authorization header and tokens are
 *     NEVER part of an event — `captureApiError` consumes the normalized
 *     error object and picks only the safe fields, and `raw` is excluded.
 *
 * The production collector is an infrastructure decision: attach a real
 * sink in `sink()` when one exists (documented in
 * docs/production/OBSERVABILITY-RUNBOOK.md). Until then the buffer is the
 * truthful answer to "where do panel diagnostics go".
 */

import { IS_PRODUCTION } from "../config/env";

const BUFFER_LIMIT = 50;
const buffer = [];

function categoryForStatus(status) {
  if (status === null || status === undefined) return "network_failure";
  if (status >= 500) return "server_failure";
  return "api_failure";
}

/** Current SPA route, when a router history is available. */
function currentRoute() {
  try {
    return window.location.pathname || null;
  } catch {
    return null;
  }
}

function userAgent() {
  try {
    return window.navigator?.userAgent ?? null;
  } catch {
    return null;
  }
}

function emit(event) {
  buffer.push(event);
  if (buffer.length > BUFFER_LIMIT) buffer.shift();
  if (!IS_PRODUCTION) {
    // eslint-disable-next-line no-console
    console.warn("[diagnostics]", event.category, event);
  }
}

/**
 * API failure (5xx or network). `normalizedError` is the object produced by
 * normalizeApiError: { code, status, message, correlation_id, path, raw }.
 * Only the safe projection is kept; `raw` (axios error with headers/bodies)
 * is deliberately dropped.
 */
export function captureApiError(normalizedError, context = {}) {
  const status = normalizedError?.status ?? null;
  emit({
    app: "panel",
    timestamp: new Date().toISOString(),
    category: categoryForStatus(status),
    route: context.route ?? currentRoute(),
    action: context.action ?? null,
    requestId: normalizedError?.correlation_id ?? null,
    httpStatus: status,
    backendCode: normalizedError?.code ?? null,
    backendPath: normalizedError?.path ?? null,
    message: String(normalizedError?.message ?? "").slice(0, 200),
    userAgent: userAgent(),
  });
}

/** Render crash, captured by the ErrorBoundary. */
export function captureRenderError(error, info) {
  emit({
    app: "panel",
    timestamp: new Date().toISOString(),
    category: "render_crash",
    route: currentRoute(),
    action: null,
    requestId: null,
    httpStatus: null,
    backendCode: null,
    message: String(error?.message ?? error ?? "").slice(0, 200),
    componentStack: String(info?.componentStack ?? "").slice(0, 500),
    userAgent: userAgent(),
  });
}

/** Global JS error or unhandled promise rejection. */
export function captureGlobalError(detail, { kind } = {}) {
  emit({
    app: "panel",
    timestamp: new Date().toISOString(),
    category: kind === "unhandledrejection" ? "unhandled_rejection" : "global_error",
    route: currentRoute(),
    action: null,
    requestId: null,
    httpStatus: null,
    backendCode: null,
    message: String(detail ?? "").slice(0, 200),
    userAgent: userAgent(),
  });
}

/** Read-only view for support/debug tooling and tests. */
export function recentEvents() {
  return [...buffer];
}

export function clearDiagnostics() {
  buffer.length = 0;
}

/**
 * Wire the global handlers once (called from src/index.js). Render crashes
 * are reported by the ErrorBoundary; these cover what a boundary cannot see.
 */
export function installGlobalDiagnostics() {
  if (typeof window === "undefined") return;
  window.addEventListener("error", (event) => {
    captureGlobalError(event?.message ?? "unknown error", { kind: "error" });
  });
  window.addEventListener("unhandledrejection", (event) => {
    captureGlobalError(event?.reason?.message ?? String(event?.reason ?? "unknown rejection"), {
      kind: "unhandledrejection",
    });
  });
}
