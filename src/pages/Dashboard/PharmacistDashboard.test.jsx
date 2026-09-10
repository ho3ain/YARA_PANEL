import { screen } from "@testing-library/react";

import PharmacistDashboard from "./PharmacistDashboard";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

describe("PharmacistDashboard (honest dashboard)", () => {
  it("shows NO fabricated KPI numbers — only an explicit unavailable state", () => {
    renderWithAuth(<PharmacistDashboard />, { user: aPharmacistUser() });

    // None of the removed fake numbers may reappear.
    expect(screen.queryByText("120")).not.toBeInTheDocument();
    expect(screen.queryByText("18")).not.toBeInTheDocument();
    expect(screen.queryByText("72")).not.toBeInTheDocument();
    expect(screen.queryByText("5")).not.toBeInTheDocument();

    expect(screen.getByText(/هیچ شاخص آماری/)).toBeInTheDocument();
  });

  it("greets with the real session identity only", () => {
    renderWithAuth(<PharmacistDashboard />, { user: aPharmacistUser() });

    expect(screen.getByText(/pharmacist@e2e\.invalid/)).toBeInTheDocument();
  });

  it("anonymous session renders the unknown-user label (no invented identity)", () => {
    renderWithAuth(<PharmacistDashboard />, { user: null });

    expect(screen.getByText("کاربر ناشناس")).toBeInTheDocument();
  });
});
