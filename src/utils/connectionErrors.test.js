import {
  describeConnectionError,
  CONNECTION_MESSAGES,
  PHARMACY_PERMISSION_LABELS,
} from "./connectionErrors";

/**
 * The connection error mapper must be deterministic, context-aware and never
 * leak raw backend strings into the UI (same contract as authErrors).
 */

const envelope = (overrides = {}) => ({
  code: null,
  status: null,
  message: "raw backend text",
  correlation_id: null,
  raw: {},
  ...overrides,
});

describe("describeConnectionError", () => {
  it("maps a null status (network failure) to the honest network message", () => {
    const out = describeConnectionError(new Error("boom"), "lookup");
    expect(out.message).toBe(CONNECTION_MESSAGES.networkError);
  });

  it("maps 404 to invalid-code for lookup and accept contexts", () => {
    expect(describeConnectionError(envelope({ status: 404 }), "lookup").message).toBe(
      CONNECTION_MESSAGES.invalidCode,
    );
    expect(describeConnectionError(envelope({ status: 404 }), "accept").message).toBe(
      CONNECTION_MESSAGES.invalidCode,
    );
  });

  it("maps 410 (expired/consumed — replay-safe backend) to the fresh-code guidance", () => {
    expect(describeConnectionError(envelope({ status: 410 }), "lookup").message).toBe(
      CONNECTION_MESSAGES.expiredOrUsed,
    );
    expect(describeConnectionError(envelope({ status: 410 }), "accept").message).toBe(
      CONNECTION_MESSAGES.expiredOrUsed,
    );
  });

  it("maps 429 (server-side rate limit, 5/min) to the wait message", () => {
    expect(describeConnectionError(envelope({ status: 429 }), "lookup").message).toBe(
      CONNECTION_MESSAGES.rateLimited,
    );
  });

  it("maps the stable role/membership code to the membership message", () => {
    const out = describeConnectionError(
      envelope({ status: 403, code: "CONNECTION_PHARMACY_ROLE_REQUIRED" }),
      "accept",
    );
    expect(out.message).toBe(CONNECTION_MESSAGES.membershipRequired);
  });

  it("maps a code-less 403 on accept to the duplicate-connection message, on lookup to forbidden, on list to membership", () => {
    expect(describeConnectionError(envelope({ status: 403 }), "accept").message).toBe(
      CONNECTION_MESSAGES.duplicateConnection,
    );
    expect(describeConnectionError(envelope({ status: 403 }), "lookup").message).toBe(
      CONNECTION_MESSAGES.forbidden,
    );
    expect(describeConnectionError(envelope({ status: 403 }), "list").message).toBe(
      CONNECTION_MESSAGES.membershipRequired,
    );
  });

  it("maps 5xx to the server message — never a fake success, never the raw text", () => {
    const out = describeConnectionError(
      envelope({ status: 503, message: "connection pool exhausted at 10.0.0.5" }),
      "list",
    );
    expect(out.message).toBe(CONNECTION_MESSAGES.serverError);
    expect(out.message).not.toContain("10.0.0.5");
  });

  it("threads the correlation id through for support tickets (X-Request-Id contract)", () => {
    const out = describeConnectionError(
      envelope({ status: 500, correlation_id: "req-abc-123" }),
      "lookup",
    );
    expect(out.correlationId).toBe("req-abc-123");
  });

  it("maps unmapped 4xx to the context-appropriate generic failure message", () => {
    expect(describeConnectionError(envelope({ status: 409 }), "accept").message).toBe(
      CONNECTION_MESSAGES.actionFailed,
    );
    expect(describeConnectionError(envelope({ status: 409 }), "list").message).toBe(
      CONNECTION_MESSAGES.listFailed,
    );
  });

  it("exposes Persian labels for exactly the server-enforced pharmacy permission vocabulary", () => {
    expect(Object.keys(PHARMACY_PERMISSION_LABELS).sort()).toEqual([
      "manage_refills",
      "view_prescriptions",
    ]);
  });
});
