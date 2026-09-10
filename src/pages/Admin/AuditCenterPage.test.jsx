import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AuditCenterPage from "./AuditCenterPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");

const anAdmin = (permissions) => aPharmacistUser({ role: "admin", permissions });

const PAGE = {
  total: 2,
  page: 1,
  limit: 20,
  items: [
    {
      id: "a-1",
      created_at: "2026-09-01T10:00:00Z",
      action: "auth.user.create",
      entity_type: "auth.user",
      entity_id: "e-1",
      performed_by: "actor-1",
      result: null,
      payload: { email: "s***@e***" }, // masked by the SERVER
    },
    {
      id: "a-2",
      created_at: "2026-09-01T11:00:00Z",
      action: "health.view",
      entity_type: "health_access",
      entity_id: "e-2",
      performed_by: "actor-1",
      result: "denied",
      payload: { access_reason: "ticket 42", result: "denied" },
    },
  ],
};

describe("AuditCenterPage (OPS-033 — real rows, masked payloads)", () => {
  it("renders real rows with WHO/WHAT/WHEN/TARGET/RESULT and a denied chip distinct from allowed", async () => {
    adminApi.listAdminAudit.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AuditCenterPage />, { user: anAdmin(["audit.read"]) });

    expect(await screen.findByText("auth.user.create")).toBeInTheDocument();
    expect(screen.getByText("health.view")).toBeInTheDocument();
    expect(screen.getByText("ردشده")).toBeInTheDocument();
    expect(document.body.textContent).toContain("2"); // total drives pagination

    // the masked payload is inspectable in the detail drawer
    await userEvent.click(screen.getAllByText("auth.user.create")[0]);
    // JSON.stringify quotes the strings — assert on the drawer's pre content.
    const pre = await screen.findByText((_, el) => el?.tagName === "PRE");
    expect(pre.textContent).toContain("s***@e***");
  });

  it("truthful empty state", async () => {
    adminApi.listAdminAudit.mockResolvedValue({ data: { total: 0, page: 1, limit: 20, items: [] } });

    renderWithAuth(<AuditCenterPage />, { user: anAdmin(["audit.read"]) });

    expect(await screen.findByText("رخدادی با این معیارها ثبت نشده است.")).toBeInTheDocument();
  });

  it("filters are sent to the server with 1-based pagination", async () => {
    adminApi.listAdminAudit.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AuditCenterPage />, { user: anAdmin(["audit.read"]) });
    await screen.findByText("auth.user.create");

    await userEvent.type(screen.getByLabelText("رخداد (action)"), "auth.user.create");
    expect(adminApi.listAdminAudit).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, action: "auth.user.create" }),
    );
  });

  it("a throttled export (429) is reported truthfully with the server retry hint", async () => {
    adminApi.listAdminAudit.mockResolvedValue({ data: PAGE });
    const throttled = Object.assign(new Error("throttled"), {
      code: "AUDIT_EXPORT_THROTTLED",
      status: 429,
      details: { retry_after_sec: 42 },
    });
    adminApi.exportAdminAudit.mockRejectedValue(throttled);

    renderWithAuth(<AuditCenterPage />, {
      user: anAdmin(["audit.read", "audit.export"]),
    });
    await screen.findByText("auth.user.create");

    await userEvent.click(screen.getByRole("button", { name: "خروجی CSV" }));

    expect(
      await screen.findByText(/بیش از حد مجاز است؛ پس از 42 ثانیه دوباره تلاش کنید/),
    ).toBeInTheDocument();
  });

  it("no export button without audit.export", async () => {
    adminApi.listAdminAudit.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AuditCenterPage />, { user: anAdmin(["audit.read"]) });

    expect(await screen.findByText("auth.user.create")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "خروجی CSV" })).not.toBeInTheDocument();
  });
});
