/**
 * ADMIN API — WIRE CONTRACT (regression for the dropped-query-params defect).
 *
 * `request()` substitutes `{placeholder}` path segments from its `params`
 * option and puts the query string ONLY where `query` is given. Nine admin
 * functions passed their filters as `params` against placeholder-free paths, so
 * nothing reached the wire: GET /admin/analytics/summary went out without the
 * REQUIRED `workspace` and the server answered 400
 * ANALYTICS.WORKSPACE_NOT_ALLOWED, and every admin list/CSV export ignored its
 * own filters, search and pagination.
 *
 * These tests mock at the axios adapter boundary (the same seam
 * __tests__/client.test.js uses) and assert what the client actually sends —
 * including the serialized URI, so a config object that axios would drop cannot
 * pass. openapi/openapi-v1.yaml declares every parameter asserted here as
 * `in: query` (workspace is required).
 */
import api from "../client";
import { request } from "../http";
import { ENDPOINTS } from "../endpoints";
import {
  exportAdminAudit,
  getAdminAnalyticsSummary,
  getAdminOverview,
  getAdminVerificationQueue,
  listAdminAudit,
  listAdminDoctors,
  listAdminOrganizations,
  listAdminPharmacies,
  listAdminUsers,
} from "../adminApi";

let transport;

describe("adminApi — filters reach the wire as query parameters", () => {
  beforeEach(() => {
    localStorage.clear();
    transport = jest.fn().mockResolvedValue({ status: 200, data: {} });
    api.defaults.adapter = async (config) => {
      const res = await transport(config);
      return typeof res === "object" && res !== null && "status" in res
        ? res
        : { status: 200, data: res ?? {}, config };
    };
  });

  const sent = () => transport.mock.calls[0][0];

  it("analytics summary sends the REQUIRED workspace plus the range", async () => {
    await getAdminAnalyticsSummary({ workspace: "support", from: "2026-08-17T00:00:00.000Z" });

    const config = sent();
    expect(String(config.method).toUpperCase()).toBe("GET");
    expect(config.url).toBe("/admin/analytics/summary");
    expect(config.params).toEqual({
      workspace: "support",
      from: "2026-08-17T00:00:00.000Z",
    });
    // The serialized URI is the real contract — this is what the server sees
    // (getUri prefixes the configured baseURL, so compare the path + query).
    const uri = new URL(api.getUri(config), "http://base.invalid");
    expect(uri.pathname).toBe("/admin/analytics/summary");
    expect(uri.searchParams.get("workspace")).toBe("support");
    expect(uri.searchParams.get("from")).toBe("2026-08-17T00:00:00.000Z");
  });

  it("admin users list sends page/limit/q/role/status and the date bounds", async () => {
    await listAdminUsers({
      page: 3,
      limit: 20,
      q: "qa.admin",
      role: "support",
      status: "active",
      created_from: "2026-01-01T00:00:00.000Z",
      created_to: "2026-09-01T00:00:00.000Z",
    });

    expect(sent().url).toBe("/admin/users");
    expect(sent().params).toEqual({
      page: 3,
      limit: 20,
      q: "qa.admin",
      role: "support",
      status: "active",
      created_from: "2026-01-01T00:00:00.000Z",
      created_to: "2026-09-01T00:00:00.000Z",
    });
  });

  it("audit CSV export is a POST whose filters still travel as query", async () => {
    await exportAdminAudit({ entity_type: "support_ticket", action: "reply", from: "2026-08-01T00:00:00.000Z" });

    const config = sent();
    expect(String(config.method).toUpperCase()).toBe("POST");
    expect(config.url).toBe("/admin/audit/export");
    expect(config.params).toEqual({
      entity_type: "support_ticket",
      action: "reply",
      from: "2026-08-01T00:00:00.000Z",
    });
  });

  it.each([
    ["overview", () => getAdminOverview({ from: "2026-08-01T00:00:00.000Z", to: "2026-09-01T00:00:00.000Z" }), "/admin/overview"],
    ["audit list", () => listAdminAudit({ page: 2, limit: 50, action: "status_change" }), "/admin/audit"],
    ["organizations", () => listAdminOrganizations({ page: 2, q: "دارو", kind: "pharmacy" }), "/admin/organizations"],
    ["pharmacies", () => listAdminPharmacies({ page: 4, limit: 10, q: "tehran", active: true }), "/admin/pharmacies"],
    ["doctors", () => listAdminDoctors({ page: 2, q: "dr", verification_status: "PENDING" }), "/admin/doctors"],
    ["verification queue", () => getAdminVerificationQueue({ status: "PENDING" }), "/admin/verifications"],
  ])("%s sends its filters as query", async (_label, call, url) => {
    await call();

    const config = sent();
    expect(config.url).toBe(url);
    expect(config.params).toBeTruthy();
    expect(Object.keys(config.params).length).toBeGreaterThan(0);
    // Nothing may be left behind in the path: no unsubstituted placeholder and
    // no bare object smuggled into the URL.
    expect(config.url).not.toMatch(/\{/);
    expect(new URL(api.getUri(config), "http://base.invalid").search).not.toBe("");
  });

  it("documents WHY: the old `params` shape sends no query at all", async () => {
    // Exactly what the nine functions used to do. `params` only fills
    // `{placeholder}` segments, so on a placeholder-free path it is inert.
    await request(ENDPOINTS.admin.analyticsSummary, {
      params: { workspace: "support", from: "2026-08-17T00:00:00.000Z" },
    });

    const config = sent();
    expect(config.url).toBe("/admin/analytics/summary");
    expect(config.params).toBeUndefined();
    expect(new URL(api.getUri(config), "http://base.invalid").search).toBe("");
  });
});
