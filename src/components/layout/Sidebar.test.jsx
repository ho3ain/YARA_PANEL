import { screen } from "@testing-library/react";

import Sidebar from "./Sidebar";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

describe("Sidebar (permission-aware navigation)", () => {
  it("renders the pharmacy workspace entries for a pharmacist", () => {
    renderWithAuth(<Sidebar />, {
      user: aPharmacistUser(),
      route: "/pharmacy",
    });

    expect(screen.getByText("داشبورد")).toBeInTheDocument();
    expect(screen.getByText("نسخه‌ها")).toBeInTheDocument();
    expect(screen.getByText("درخواست‌های تمدید")).toBeInTheDocument();
    expect(screen.getByText("پروفایل داروخانه")).toBeInTheDocument();
  });

  it("marks only the active entry (aria-current)", () => {
    renderWithAuth(<Sidebar />, {
      user: aPharmacistUser(),
      route: "/pharmacy/prescriptions",
    });

    const active = screen.getByRole("link", { name: /نسخه‌ها/ });
    expect(active).toHaveAttribute("aria-current", "page");

    const dashboard = screen.getByRole("link", { name: /داشبورد/ });
    expect(dashboard).not.toHaveAttribute("aria-current");
  });

  it("an unsupported workspace segment renders no entries (no decorative nav)", () => {
    renderWithAuth(<Sidebar />, {
      user: aPharmacistUser({ role: "patient" }),
      route: "/pharmacy",
    });

    // Patient has no workspace; sidebar shows the honest empty note only.
    expect(screen.getByText(/بخشی برای این فضای کاری فعال نیست/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
