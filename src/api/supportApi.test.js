import {
  buildTicketListParams,
  listSupportTickets,
  listSupportCategories,
  getSupportTicket,
  listTicketMessages,
  sendTicketMessage,
  markTicketRead,
  setTicketStatus,
  getCustomerContext,
  listAdminSupportCategories,
  createSupportCategory,
  updateSupportCategory,
  getSupportTeamWorkload,
  setOrgMemberStatus,
  SUPPORT_TICKET_TRANSITIONS,
} from "./supportApi";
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

describe("supportApi — ticket detail seam (OPS-052)", () => {
  it("reads the detail through the canonical param route", () => {
    getSupportTicket("t-9");
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.ticketDetail, {
      params: { ticket_id: "t-9" },
    });
  });

  it("the thread request carries the cursor EXACTLY as the DTO defines it", () => {
    listTicketMessages("t-9", { before_seq: 42, limit: 30 });
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.ticketMessages, {
      params: { ticket_id: "t-9" },
      query: { before_seq: 42, limit: 30 },
    });
    // no cursor → no invented default cursor
    listTicketMessages("t-9");
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.support.ticketMessages, {
      params: { ticket_id: "t-9" },
      query: { limit: 30 },
    });
  });

  it("a DIRECT send carries the mandatory Idempotency-Key header + CUSTOMER|INTERNAL visibility", () => {
    sendTicketMessage("t-9", { content: "متن", visibility: "INTERNAL" }, "key-1");
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.ticketMessageCreate, {
      params: { ticket_id: "t-9" },
      data: { content: "متن", visibility: "INTERNAL" },
      headers: { "Idempotency-Key": "key-1" },
    });
  });

  it("read marking is a PATCH with no body semantics", () => {
    markTicketRead("t-9");
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.ticketRead, {
      params: { ticket_id: "t-9" },
      data: {},
    });
  });

  it("status transition: escalated flag only ever sent as TRUE (no un-escalate invention)", () => {
    setTicketStatus("t-9", { status: "OPEN", escalated: true });
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.support.ticketStatus, {
      params: { ticket_id: "t-9" },
      data: { status: "OPEN", escalated: true },
    });
    setTicketStatus("t-9", { status: "OPEN" });
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.support.ticketStatus, {
      params: { ticket_id: "t-9" },
      data: { status: "OPEN" },
    });
  });

  it("the context request pins the EXACT contract access reason (OPS-053)", () => {
    getCustomerContext("t-9");
    expect(request).toHaveBeenCalledWith(ENDPOINTS.support.ticketContext, {
      params: { ticket_id: "t-9" },
      query: { access_reason: "ticket_id" },
    });
  });

  it("OPS-054 management seam: canonical paths, immutable slug, no delete", () => {
    listAdminSupportCategories();
    expect(request).toHaveBeenCalledWith(ENDPOINTS.admin.supportCategoryList);

    createSupportCategory({ slug: "billing", name_fa: "صورتحساب" });
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.admin.supportCategoryCreate, {
      data: { slug: "billing", name_fa: "صورتحساب" },
    });

    updateSupportCategory("c-1", { enabled: false });
    expect(request).toHaveBeenLastCalledWith(
      ENDPOINTS.admin.supportCategoryUpdate,
      { params: { category_id: "c-1" }, data: { enabled: false } },
    );

    getSupportTeamWorkload("org-1");
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.admin.supportTeamWorkload, {
      params: { org_id: "org-1" },
    });

    // OPS-012 suspension lifecycle — the ONLY member status surface
    setOrgMemberStatus("org-1", "m-1", "suspended");
    expect(request).toHaveBeenLastCalledWith(ENDPOINTS.admin.orgMemberStatus, {
      params: { org_id: "org-1", member_id: "m-1" },
      data: { status: "suspended" },
    });
  });

  it("the mirrored transition graph matches the OPS-042 machine exactly", () => {
    // Keep the UI option set honest: drift here must fail a test.
    expect(SUPPORT_TICKET_TRANSITIONS).toEqual({
      NEW: ["OPEN", "IN_PROGRESS", "WAITING_USER"],
      OPEN: ["IN_PROGRESS", "WAITING_USER", "RESOLVED", "CLOSED"],
      IN_PROGRESS: ["OPEN", "WAITING_USER", "RESOLVED", "CLOSED"],
      WAITING_USER: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
      RESOLVED: ["CLOSED", "OPEN"],
      CLOSED: ["OPEN"],
    });
  });
});
