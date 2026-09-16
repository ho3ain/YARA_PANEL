import { screen, within } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";

import OperationsShell from "./OperationsShell";
import * as notificationApi from "../api/notificationApi";
import { renderWithAuth, aPharmacistUser } from "../testUtils/renderWithAuth";

jest.mock("../api/notificationApi", () => ({
  getUnreadCount: jest.fn(),
}));

function renderShellAt(route) {
  return renderWithAuth(
    <Routes>
      <Route element={<OperationsShell />}>
        <Route path={route} element={<p>محتوای صفحه</p>} />
      </Route>
    </Routes>,
    { user: aPharmacistUser(), route },
  );
}

describe("OperationsShell a11y + layout (OPS-025)", () => {
  beforeEach(() => {
    notificationApi.getUnreadCount.mockReset();
    notificationApi.getUnreadCount.mockResolvedValue({ data: { count: 0 } });
  });

  it("provides a keyboard skip link to the main content landmark", () => {
    renderShellAt("/pharmacy/prescriptions");

    const skip = screen.getByRole("link", { name: "پرش به محتوای اصلی" });
    expect(skip).toHaveAttribute("href", "#main-content");

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it("renders Persian breadcrumbs for the workspace route", () => {
    renderShellAt("/pharmacy/prescriptions");

    const trail = screen.getByLabelText("مسیر صفحه");
    expect(trail).toBeInTheDocument();
    expect(screen.getAllByText("داروخانه").length).toBeGreaterThan(0);
    expect(screen.getAllByText("نسخه‌ها").length).toBeGreaterThan(0);
  });

  it("labels every crumb in Persian — no raw English route fragment leaks through", () => {
    // /admin/analytics used to render the literal segment "analytics" (and
    // /admin/notifications "notifications") because SEGMENT_LABELS covered only
    // nine segments; the fallback echoed the URL.
    renderShellAt("/admin/analytics");

    const trail = screen.getByLabelText("مسیر صفحه");
    expect(within(trail).getByText("مدیریت پلتفرم")).toBeInTheDocument();
    expect(within(trail).getByText("تحلیل عملیات")).toBeInTheDocument();
    expect(within(trail).queryByText("analytics")).not.toBeInTheDocument();
    expect(within(trail).queryByText("admin")).not.toBeInTheDocument();
  });

  it("distinguishes the support WORKSPACE from the admin's support page", () => {
    renderShellAt("/admin/support");
    const trail = screen.getByLabelText("مسیر صفحه");
    expect(within(trail).getByText("مدیریت پلتفرم")).toBeInTheDocument();
    expect(within(trail).getByText("مدیریت پشتیبانی")).toBeInTheDocument();
    expect(within(trail).queryByText("support")).not.toBeInTheDocument();
  });

  it("names an identifier segment «جزئیات» instead of echoing the raw id", () => {
    const userId = "2f1c9a6e-6b7a-4d2e-9f31-0c2a5b7d8e90";
    renderShellAt(`/admin/users/${userId}`);

    const trail = screen.getByLabelText("مسیر صفحه");
    expect(within(trail).getByText("کاربران")).toBeInTheDocument();
    expect(within(trail).getByText("جزئیات")).toBeInTheDocument();
    expect(within(trail).queryByText(userId)).not.toBeInTheDocument();
  });

  it("renders the routed page content inside the shell", () => {
    renderShellAt("/pharmacy/prescriptions");

    expect(screen.getByText("محتوای صفحه")).toBeInTheDocument();
  });
});
