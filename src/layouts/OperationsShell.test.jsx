import { screen } from "@testing-library/react";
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

  it("renders the routed page content inside the shell", () => {
    renderShellAt("/pharmacy/prescriptions");

    expect(screen.getByText("محتوای صفحه")).toBeInTheDocument();
  });
});
