import {
  captureApiError,
  captureRenderError,
  captureGlobalError,
  recentEvents,
  clearDiagnostics,
} from "./diagnostics";

/**
 * OPS-124.6 gates — the panel diagnostics layer:
 *   - an API failure becomes an event carrying the backend X-Request-Id,
 *     status and errorCode (the incident correlation handle);
 *   - the RAW axios error (headers, bodies, Authorization) is NEVER copied
 *     into the event — asserted by string inspection;
 *   - render crashes and global errors produce their own categories;
 *   - the buffer is bounded (50) — no unbounded memory growth.
 */
describe("panel diagnostics (OPS-124.6)", () => {
  beforeEach(() => {
    clearDiagnostics();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("an API 500 becomes a server_failure event with the backend requestId", () => {
    captureApiError(
      {
        code: "INTERNAL_ERROR",
        status: 500,
        message: "Internal server error",
        correlation_id: "e2e-observability-001",
        path: "/support/tickets/abc/messages",
        raw: { headers: { Authorization: "Bearer SECRET" } },
      },
      { action: "/support/tickets/abc/messages", route: "/support" },
    );

    const [event] = recentEvents();
    expect(event.app).toBe("panel");
    expect(event.category).toBe("server_failure");
    expect(event.requestId).toBe("e2e-observability-001");
    expect(event.httpStatus).toBe(500);
    expect(event.backendCode).toBe("INTERNAL_ERROR");
    expect(event.route).toBe("/support");
    expect(event.timestamp).toBeTruthy();
    // the incident handle is present, the credentials are not
    expect(JSON.stringify(event)).not.toContain("SECRET");
    expect(JSON.stringify(event)).not.toContain("Bearer");
    expect(event.raw).toBeUndefined();
  });

  it("a network failure (no response) is captured as its own category", () => {
    captureApiError({
      code: null,
      status: null,
      message: "Network Error",
      correlation_id: null,
      path: null,
      raw: {},
    });
    expect(recentEvents()[0].category).toBe("network_failure");
    expect(recentEvents()[0].httpStatus).toBeNull();
  });

  it("a render crash keeps the message and component stack, nothing else", () => {
    captureRenderError(new Error("boom"), { componentStack: "\n    in Bomb" });
    const [event] = recentEvents();
    expect(event.category).toBe("render_crash");
    expect(event.message).toBe("boom");
    expect(event.componentStack).toContain("in Bomb");
  });

  it("unhandled rejections and global errors get distinct categories", () => {
    captureGlobalError("x is not a function", { kind: "unhandledrejection" });
    captureGlobalError("script error", { kind: "error" });
    expect(recentEvents().map((e) => e.category)).toEqual([
      "unhandled_rejection",
      "global_error",
    ]);
  });

  it("the buffer never exceeds 50 events", () => {
    for (let i = 0; i < 60; i += 1) {
      captureGlobalError(`e${i}`, { kind: "error" });
    }
    expect(recentEvents()).toHaveLength(50);
    expect(recentEvents()[0].message).toBe("e10");
  });
});
