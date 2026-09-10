import { buildTicketListParams, listSupportTickets, listSupportCategories } from "./supportApi";
import { request, serializeQuery } from "./http";
import { ENDPOINTS } from "./endpoints";

jest.mock("./http", () => {
  const actual = jest.requireActual("./http");
  return { ...actual, request: jest.fn() };
});

/**
 * OPS-051 unit gate — the request-shaping layer. The backend binds
 * `status=A&status=B` (repeatable, @Transform(toArray)); axios' default
 * `status[]=…` would be silently stripped and the filter would VANISH. These
 * tests pin the exact wire shape, the 100-row bound, and that no
 * organization_id is ever sent (scope is server-derived).
 */
describe("supportApi — request shaping (OPS-051)", () => {
  it("serializes repeatable arrays exactly as the DTO binds them", () => {
    expect(
      serializeQuery({
        status: ["OPEN", "NEW"],
        priority: ["HIGH"],
        page: 2,
        limit: 50,
        escalated: false,
      }),
    ).toBe("status=OPEN&status=NEW&priority=HIGH&page=2&limit=50&escalated=false");
  });

  it("drops empty params instead of sending noise", () => {
    expect(serializeQuery({ q: "", status: [], page: 1 })).toBe("page=1");
  });

  it("builds params from UI state with ONLY contracted fields", () => {
    const params = buildTicketListParams({
      q: "رمز عبور",
      status: ["OPEN"],
      category: "c-1",
      assignee: "me",
      escalated: false,
      updatedFrom: "2026-09-01T00:00:00Z",
      updatedTo: "2026-09-09T23:59:59Z",
    });
    expect(params).toEqual({
      page: 1,
      limit: 20,
      sort: "updated_desc",
      q: "رمز عبور",
      status: ["OPEN"],
      category: "c-1",
      assignee: "me",
      escalated: false,
      updated_from: "2026-09-01T00:00:00Z",
      updated_to: "2026-09-09T23:59:59Z",
    });
    expect(Object.keys(params)).not.toContain("organization_id");
  });

  it("never requests more than the server's 100-row bound", () => {
    expect(buildTicketListParams({ page: 3, limit: 5000 }).limit).toBe(100);
    expect(buildTicketListParams({ page: 3, limit: 5000 }).page).toBe(3);
  });

  it("truncates q to the contracted 64 characters", () => {
    expect(buildTicketListParams({ q: "x".repeat(80) }).q).toHaveLength(64);
  });

  it("sends the list through the registry with the repeatable serializer", () => {
    listSupportTickets({ status: ["OPEN", "NEW"], page: 2, limit: 50 });
    expect(request).toHaveBeenCalledWith(
      ENDPOINTS.support.ticketsList,
      expect.objectContaining({
        query: expect.objectContaining({ status: ["OPEN", "NEW"], page: 2, limit: 50 }),
        paramsSerializer: serializeQuery,
      }),
    );
  });

  it("reads the categories through the registry", () => {
    listSupportCategories();
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.categoriesList);
  });
});
