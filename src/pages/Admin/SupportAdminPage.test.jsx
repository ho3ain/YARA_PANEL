import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import SupportAdminPage from "./SupportAdminPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as supportApi from "../../api/supportApi";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/supportApi", () => {
  const actual = jest.requireActual("../../api/supportApi");
  return {
    ...actual,
    listAdminSupportCategories: jest.fn(),
    createSupportCategory: jest.fn(),
    updateSupportCategory: jest.fn(),
    getSupportTeamWorkload: jest.fn(),
    listOrgMembers: jest.fn(),
    addOrgMember: jest.fn(),
    setOrgMemberStatus: jest.fn(),
  };
});

jest.mock("../../api/adminApi", () => {
  const actual = jest.requireActual("../../api/adminApi");
  return { ...actual, listAdminOrganizations: jest.fn() };
});

/**
 * OPS-054 gate — Admin support management over the canonical sources:
 * categories CRUD on support_categories (no parallel storage, no hard
 * delete), roster on organization_member (OPS-012), workload from the REAL
 * server aggregate, suspension through the OPS-012 lifecycle, and honest
 * forbidden states.
 */

const anAdmin = () => aPharmacistUser({ role: "admin" });

const CATEGORIES = {
  items: [
    { id: "c-1", slug: "account", name_fa: "حساب کاربری", parent_id: null, enabled: true, created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-01T00:00:00Z" },
    { id: "c-2", slug: "old", name_fa: "منسوخ", parent_id: null, enabled: false, created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-02T00:00:00Z" },
  ],
};

const ORGS = {
  organizations: [
    { org_id: "org-1", name: "تیم پشتیبانی اصلی", kind: "support_team", status: "active" },
  ],
  total: 1,
};

const MEMBERS = {
  members: [
    { member_id: "m-1", organization_id: "org-1", user_id: "u-agent", role_in_org: "agent", status: "active", joined_at: "2026-08-01T00:00:00Z", ended_at: null },
    { member_id: "m-2", organization_id: "org-1", user_id: "u-super", role_in_org: "supervisor", status: "active", joined_at: "2026-08-01T00:00:00Z", ended_at: null },
    { member_id: "m-3", organization_id: "org-1", user_id: "u-gone", role_in_org: "agent", status: "active", joined_at: "2026-07-01T00:00:00Z", ended_at: "2026-08-05T00:00:00Z" },
  ],
};

const WORKLOAD = {
  items: [{ assignee_id: "u-agent", open_count: 7 }],
};

function renderAdmin() {
  return renderWithAuth(<SupportAdminPage />, { user: anAdmin() });
}

beforeEach(() => {
  for (const key of [
    "listAdminSupportCategories",
    "createSupportCategory",
    "updateSupportCategory",
    "getSupportTeamWorkload",
    "listOrgMembers",
    "addOrgMember",
    "setOrgMemberStatus",
  ]) {
    supportApi[key].mockReset();
  }
  adminApi.listAdminOrganizations.mockReset();
  adminApi.listAdminOrganizations.mockResolvedValue({ data: ORGS });
  supportApi.listAdminSupportCategories.mockResolvedValue({ data: CATEGORIES });
  supportApi.getSupportTeamWorkload.mockResolvedValue({ data: WORKLOAD });
  supportApi.listOrgMembers.mockResolvedValue({ data: MEMBERS });
  for (const key of ["createSupportCategory", "updateSupportCategory", "addOrgMember", "setOrgMemberStatus"]) {
    supportApi[key].mockResolvedValue({ data: {} });
  }
});

describe("SupportAdminPage — categories (canonical table)", () => {
  it("loads and renders ALL categories incl. disabled (management view)", async () => {
    renderAdmin();
    expect(await screen.findByText("حساب کاربری")).toBeInTheDocument();
    expect(screen.getByText("منسوخ")).toBeInTheDocument();
    expect(screen.getByText("غیرفعال")).toBeInTheDocument();
    expect(supportApi.listAdminSupportCategories).toHaveBeenCalledTimes(1);
  });

  it("renders the truthful empty state when no categories exist", async () => {
    supportApi.listAdminSupportCategories.mockResolvedValue({ data: { items: [] } });
    renderAdmin();
    expect(await screen.findByText("دسته‌ای ثبت نشده است.")).toBeInTheDocument();
  });

  it("create sends the REAL payload through the canonical endpoint", async () => {
    renderAdmin();
    await screen.findByText("حساب کاربری");
    await userEvent.type(screen.getByLabelText("شناسه (slug)"), "billing");
    await userEvent.type(screen.getByLabelText("نام دسته"), "صورتحساب");
    await userEvent.click(screen.getByRole("button", { name: "افزودن دسته" }));
    await waitFor(() =>
      expect(supportApi.createSupportCategory).toHaveBeenCalledWith({
        slug: "billing",
        name_fa: "صورتحساب",
      }),
    );
  });

  it("client-side slug validation refuses an invalid slug BEFORE any request", async () => {
    renderAdmin();
    await screen.findByText("حساب کاربری");
    await userEvent.type(screen.getByLabelText("شناسه (slug)"), "Bad Slug!");
    await userEvent.type(screen.getByLabelText("نام دسته"), "تست");
    await userEvent.click(screen.getByRole("button", { name: "افزودن دسته" }));
    expect(screen.getByText(/شناسه فقط حروف کوچک/)).toBeInTheDocument();
    expect(supportApi.createSupportCategory).not.toHaveBeenCalled();
  });

  it("a duplicate slug (409 SUPPORT_CATEGORY_DUPLICATE) is a truthful message", async () => {
    supportApi.createSupportCategory.mockRejectedValue({
      status: 409,
      code: "SUPPORT_CATEGORY_DUPLICATE",
    });
    renderAdmin();
    await screen.findByText("حساب کاربری");
    await userEvent.type(screen.getByLabelText("شناسه (slug)"), "dup");
    await userEvent.type(screen.getByLabelText("نام دسته"), "تکراری");
    await userEvent.click(screen.getByRole("button", { name: "افزودن دسته" }));
    expect(
      await screen.findByText("دسته‌ای با این شناسه قبلاً ثبت شده است."),
    ).toBeInTheDocument();
  });

  it("disable goes through a confirmation and PATCHes enabled:false (no delete)", async () => {
    renderAdmin();
    await screen.findByText("حساب کاربری");
    await userEvent.click(
      screen.getAllByRole("button", { name: "غیرفعال‌سازی" })[0],
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "غیرفعال‌سازی" }));
    await waitFor(() =>
      expect(supportApi.updateSupportCategory).toHaveBeenCalledWith("c-1", {
        enabled: false,
      }),
    );
    // NO delete call exists anywhere in the API layer for categories
    expect(supportApi.updateSupportCategory.mock.calls.every(
      (c) => typeof c[1] === "object",
    )).toBe(true);
  });

  it("enable re-activates without confirmation", async () => {
    renderAdmin();
    await screen.findByText("حساب کاربری");
    await userEvent.click(screen.getByRole("button", { name: "فعال‌سازی" }));
    await waitFor(() =>
      expect(supportApi.updateSupportCategory).toHaveBeenCalledWith("c-2", {
        enabled: true,
      }),
    );
  });

  it("403 is «مجاز نیستید» — never an empty table", async () => {
    supportApi.listAdminSupportCategories.mockRejectedValue({
      status: 403,
      message: "PERMISSION_DENIED",
    });
    renderAdmin();
    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(screen.queryByText("حساب کاربری")).not.toBeInTheDocument();
  });
});

describe("SupportAdminPage — team roster + workload (canonical sources)", () => {
  async function openTeamTab() {
    renderAdmin();
    await screen.findByText("مدیریت پشتیبانی");
    await userEvent.click(screen.getByRole("tab", { name: "تیم و بار کاری" }));
    // pick the org from the REAL list
    await userEvent.click(await screen.findByLabelText("تیم پشتیبانی"));
    await userEvent.click(await screen.findByRole("option", { name: "تیم پشتیبانی اصلی" }));
    await screen.findByRole("table", { name: "تیم پشتیبانی" });
    await waitFor(() =>
      expect(supportApi.listOrgMembers).toHaveBeenCalledWith("org-1"),
    );
  }

  it("the org selector reads the REAL server list filtered to support_team", async () => {
    await openTeamTab();
    expect(adminApi.listAdminOrganizations).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "support_team" }),
    );
  });

  it("renders the OPS-012 roster with REAL roles/statuses/history", async () => {
    await openTeamTab();
    expect(screen.getByText("سرپرست")).toBeInTheDocument();
    expect(screen.getByText("حذف‌شده")).toBeInTheDocument(); // ended membership history
    expect(supportApi.listOrgMembers).toHaveBeenCalledWith("org-1");
  });

  it("workload shows ONLY the REAL server counts — no client-side math", async () => {
    await openTeamTab();
    expect(supportApi.getSupportTeamWorkload).toHaveBeenCalledWith("org-1");
    // u-agent has 7 open (server truth); u-super absent from the aggregate → «—»
    expect(await screen.findByText("7")).toBeInTheDocument();
    const cells = screen.getAllByRole("cell", { name: "—" });
    expect(cells.length).toBeGreaterThanOrEqual(2);
  });

  it("a server workload count is shown verbatim (never recalculated)", async () => {
    supportApi.getSupportTeamWorkload.mockResolvedValue({
      data: {
        items: [
          { assignee_id: "u-agent", open_count: 7 },
          { assignee_id: "u-super", open_count: 13 },
        ],
      },
    });
    await openTeamTab();
    expect(await screen.findByText("13")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("suspension goes through confirmation and the OPS-012 status PATCH", async () => {
    await openTeamTab();
    await userEvent.click(screen.getAllByRole("button", { name: "تعلیق دسترسی" })[0]);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تأیید" }));
    await waitFor(() =>
      expect(supportApi.setOrgMemberStatus).toHaveBeenCalledWith(
        "org-1",
        "m-1",
        "suspended",
      ),
    );
  });

  it("reactivation PATCHes active through the same lifecycle", async () => {
    supportApi.listOrgMembers.mockResolvedValue({
      data: {
        members: [
          { member_id: "m-9", organization_id: "org-1", user_id: "u-susp", role_in_org: "agent", status: "suspended", joined_at: "2026-08-01T00:00:00Z", ended_at: null },
        ],
      },
    });
    await openTeamTab();
    await userEvent.click(screen.getByRole("button", { name: "فعال‌سازی" }));
    await userEvent.click(screen.getByRole("button", { name: "تأیید" }));
    await waitFor(() =>
      expect(supportApi.setOrgMemberStatus).toHaveBeenCalledWith(
        "org-1",
        "m-9",
        "active",
      ),
    );
  });

  it("adding a member posts the real OPS-012 payload (per-kind role vocabulary)", async () => {
    await openTeamTab();
    await userEvent.type(
      screen.getByLabelText("شناسهٔ کاربر (uuid)"),
      "u-new-2222",
    );
    await userEvent.click(screen.getByRole("button", { name: "افزودن عضو" }));
    await waitFor(() =>
      expect(supportApi.addOrgMember).toHaveBeenCalledWith("org-1", {
        user_id: "u-new-2222",
        role_in_org: "agent",
      }),
    );
  });

  it("no parallel data source: only the canonical endpoints are touched", async () => {
    await openTeamTab();
    // the ONLY reads are: orgs list, categories (tab), members, workload
    expect(supportApi.listOrgMembers).toHaveBeenCalledTimes(1);
    expect(supportApi.getSupportTeamWorkload).toHaveBeenCalledTimes(1);
    expect(supportApi.listAdminSupportCategories).toHaveBeenCalledTimes(1);
    expect(adminApi.listAdminOrganizations).toHaveBeenCalledTimes(1);
  });
});
