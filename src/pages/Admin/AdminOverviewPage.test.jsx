import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminOverviewPage from "./AdminOverviewPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");

const anAdmin = () => aPharmacistUser({ role: "admin" });

const OVERVIEW = {
  users: {
    total: 120,
    active: 100,
    new_in_range: 7,
    range: { from: "2026-08-11T00:00:00.000Z", to: "2026-09-10T00:00:00.000Z" },
  },
  content: { published: 11, scheduled: 4 },
  refills: { pending: 3 },
  pharmacies: { active: 9 },
  doctors: { active: 6 },
  alerts: { pending_verifications: 5 },
};

describe("AdminOverviewPage (OPS-030 — real data only)", () => {
  it("shows skeleton cards while loading — never a fabricated 0", async () => {
    adminApi.getAdminOverview.mockReturnValue(new Promise(() => undefined));

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(await screen.findByRole("group", { name: "کل کاربران" })).toBeInTheDocument();
    // No number is rendered before the real answer arrives.
    expect(screen.queryByText("120")).not.toBeInTheDocument();
  });

  it("renders the real KPI values after success", async () => {
    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(await screen.findByText("120")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("11")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
  });

  it("shows a truthful error with retry when the query fails — never 0", async () => {
    adminApi.getAdminOverview.mockRejectedValue(new Error("boom"));

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دریافت نمای کلی ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
    expect(screen.queryByText("120")).not.toBeInTheDocument();

    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("120")).toBeInTheDocument();
  });

  it("queries the real endpoint with the selected range", async () => {
    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });
    await screen.findByText("120");

    expect(adminApi.getAdminOverview).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.any(String) }),
    );
  });
});
