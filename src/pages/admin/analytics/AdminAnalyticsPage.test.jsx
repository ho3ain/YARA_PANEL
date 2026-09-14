import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminAnalyticsPage from "./AdminAnalyticsPage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../../testUtils/renderWithAuth";
import * as adminApi from "../../../api/adminApi";

jest.mock("../../../api/adminApi");

const anAdmin = () =>
  aPharmacistUser({ role: "admin", permissions: ["admin.overview.read"] });

const aSummary = (overrides = {}) => ({
  workspace: "support",
  range: {
    from: "2026-08-15T00:00:00.000Z",
    to: "2026-09-14T00:00:00.000Z",
  },
  total: 12,
  by_status: [
    { key: "OPEN", count: 10 },
    { key: "NEW", count: 2 },
  ],
  trend: [
    { day: "2026-09-13", count: 12 },
    { day: "2026-09-14", count: 0 },
  ],
  ...overrides,
});

describe("AdminAnalyticsPage (OPS-102)", () => {
  it("renders only the server's real per-status counts (no invented metric)", async () => {
    adminApi.getAdminAnalyticsSummary.mockResolvedValue({ data: aSummary() });
    renderWithAuth(<AdminAnalyticsPage />, { user: anAdmin() });

    await waitFor(() => {
      expect(adminApi.getAdminAnalyticsSummary).toHaveBeenCalledWith(
        expect.objectContaining({ workspace: "support" }),
      );
    });
    // KPI cards == exactly the server's by_status rows (labels from the real domain).
    expect(await screen.findByText("باز")).toBeInTheDocument();
    expect(screen.getByText("جدید")).toBeInTheDocument();
    expect(screen.getByText("۱۰")).toBeInTheDocument();
    expect(screen.getByText("۲")).toBeInTheDocument();
    // Nothing outside the server payload is fabricated as a KPI.
    expect(screen.queryByText("در انتظار بررسی")).not.toBeInTheDocument();
  });

  it("switches workspace and refetches with the new param", async () => {
    adminApi.getAdminAnalyticsSummary.mockResolvedValue({ data: aSummary() });
    renderWithAuth(<AdminAnalyticsPage />, { user: anAdmin() });
    await screen.findByText("باز");

    await userEvent.click(screen.getByLabelText("حوزه"));
    await userEvent.click(screen.getByRole("option", { name: "داروخانه" }));

    await waitFor(() => {
      expect(adminApi.getAdminAnalyticsSummary).toHaveBeenCalledWith(
        expect.objectContaining({ workspace: "pharmacy" }),
      );
    });
  });

  it("shows an explicit empty state when the server reports no events", async () => {
    adminApi.getAdminAnalyticsSummary.mockResolvedValue({
      data: aSummary({ total: 0, by_status: [], trend: [] }),
    });
    renderWithAuth(<AdminAnalyticsPage />, { user: anAdmin() });

    expect(
      await screen.findByText(/هیچ رویدادی ثبت نشده است/),
    ).toBeInTheDocument();
    // No fake zeros are drawn for an empty range.
    expect(screen.queryByText("روند روزانه")).not.toBeInTheDocument();
  });

  it("renders a 403 as a permission fact without a retry affordance", async () => {
    adminApi.getAdminAnalyticsSummary.mockRejectedValue({
      status: 403,
      message: "Forbidden",
    });
    renderWithAuth(<AdminAnalyticsPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دسترسی به تحلیل عملیات ندارید."),
    ).toBeInTheDocument();
    expect(screen.queryByText("تلاش مجدد")).not.toBeInTheDocument();
  });

  it("renders a server failure truthfully with retry (never fake zeros)", async () => {
    adminApi.getAdminAnalyticsSummary.mockRejectedValue({
      status: 500,
      message: "boom",
    });
    renderWithAuth(<AdminAnalyticsPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دریافت تحلیل ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
    expect(screen.getByText("تلاش مجدد")).toBeInTheDocument();
  });
});
