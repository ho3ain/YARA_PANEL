import { screen } from "@testing-library/react";

import Sidebar from "./Sidebar";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

describe("Sidebar (shell navigation)", () => {
  it("renders the workspace navigation entries", () => {
    renderWithAuth(<Sidebar />, { user: aPharmacistUser(), route: "/dashboard" });

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Prescriptions")).toBeInTheDocument();
    expect(screen.getByText("Refill Requests")).toBeInTheDocument();
    expect(screen.getByText("Pharmacy Profile")).toBeInTheDocument();
  });

  it("highlights only the active route", () => {
    renderWithAuth(<Sidebar />, { user: aPharmacistUser(), route: "/prescriptions" });

    const active = screen.getByRole("link", { name: /Prescriptions/ });
    expect(active.className).toContain("bg-blue-100");

    const dashboard = screen.getByRole("link", { name: /Dashboard/ });
    expect(dashboard.className).not.toContain("bg-blue-100");
  });
});
