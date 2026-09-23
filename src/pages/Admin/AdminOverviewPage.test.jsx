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
    new_in_previous_range: 5,
    change: { delta: 2, direction: "up", percent: 40 },
    range: { from: "2026-08-11T00:00:00.000Z", to: "2026-09-10T00:00:00.000Z" },
  },
  content: { published: 11, scheduled: 4 },
  refills: { pending: 3 },
  pharmacies: { active: 9 },
  doctors: { active: 6 },
  alerts: { pending_verifications: 3 },
  attention: {
    pending_doctor_verifications: 2,
    pending_pharmacy_verifications: 1,
    pending_refills: 3,
    pending_support_tickets: 4,
  },
  generated_at: "2026-09-10T12:00:00.000Z",
};

const days = (counts) =>
  counts.map((count, i) => ({
    day: `2026-09-${String(i + 1).padStart(2, "0")}`,
    count,
  }));

const TREND = {
  range: { from: "2026-08-11T00:00:00.000Z", to: "2026-09-10T00:00:00.000Z" },
  series: {
    user_registrations: { total: 7, days: days([1, 0, 2, 0, 0, 4]) },
    prescriptions: { total: 0, days: days([0, 0, 0, 0, 0, 0]) },
    refills: { total: 0, days: days([0, 0, 0, 0, 0, 0]) },
    support_tickets: { total: 3, days: days([0, 3, 0, 0, 0, 0]) },
    content_interactions: { total: 0, days: days([0, 0, 0, 0, 0, 0]) },
    connections: { total: 0, days: days([0, 0, 0, 0, 0, 0]) },
  },
  generated_at: "2026-09-10T12:00:00.000Z",
};

const HEALTH = {
  generated_at: "2026-09-10T12:00:00.000Z",
  checks: {
    api: { status: "HEALTHY", note: "self-report" },
    database: { status: "HEALTHY", latency_ms: 3 },
    redis: { status: "NOT_AVAILABLE", reason: "REDIS_HOST is not configured" },
    background_jobs: {
      status: "NOT_AVAILABLE",
      reason: "REDIS_HOST is not configured — BullMQ queues are not wired",
    },
    notifications: {
      status: "HEALTHY",
      window_hours: 24,
      total: 12,
      failed: 0,
      dead_lettered: 0,
    },
  },
};

const AUDIT = {
  total: 3,
  page: 1,
  limit: 5,
  items: [
    {
      id: "a1",
      created_at: "2026-09-10T11:00:00.000Z",
      action: "qa_seed.created",
      result: "success",
    },
    {
      id: "a2",
      created_at: "2026-09-10T10:00:00.000Z",
      action: "user.role_changed",
      result: "failure",
    },
    {
      id: "a3",
      created_at: "2026-09-10T09:00:00.000Z",
      action: "audit.read",
      result: null,
    },
  ],
};

/** Every layer resolves — the happy-path fixture for the whole dashboard. */
const mockHappy = () => {
  adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });
  adminApi.getAdminOverviewTrend.mockResolvedValue({ data: TREND });
  adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
  adminApi.listAdminAudit.mockResolvedValue({ data: AUDIT });
};

const mockPending = () => {
  adminApi.getAdminOverview.mockReturnValue(new Promise(() => undefined));
  adminApi.getAdminOverviewTrend.mockReturnValue(new Promise(() => undefined));
  adminApi.getAdminOverviewHealth.mockReturnValue(new Promise(() => undefined));
  adminApi.listAdminAudit.mockReturnValue(new Promise(() => undefined));
};

describe("AdminOverviewPage (dashboard upgrade — real data only)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows skeletons everywhere while loading — never a fabricated number", async () => {
    mockPending();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByRole("group", { name: "کل کاربران" }),
    ).toBeInTheDocument();
    // No KPI number is rendered before the real answer arrives.
    expect(screen.queryByText("۱۲۰")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "روند روزانهٔ رویدادها" })).not.toBeInTheDocument();
  });

  it("renders the real KPI values and the previous-window change badge", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(await screen.findByText("۱۲۰")).toBeInTheDocument();
    expect(screen.getByText("۱۰۰")).toBeInTheDocument();
    expect(screen.getByText("۷")).toBeInTheDocument();
    expect(screen.getByText("۱۱")).toBeInTheDocument();
    expect(screen.getByText("۹")).toBeInTheDocument();
    expect(screen.getByText("۶")).toBeInTheDocument();
    // 7 new vs 5 previous → the real badge: +2 (+۴۰٪)
    expect(screen.getByText("▲ ۲ (۴۰٪)")).toBeInTheDocument();
  });

  it("renders the change badge WITHOUT a percent when the previous window was empty", async () => {
    adminApi.getAdminOverview.mockResolvedValue({
      data: {
        ...OVERVIEW,
        users: {
          ...OVERVIEW.users,
          new_in_previous_range: 0,
          change: { delta: 7, direction: "up" },
        },
      },
    });
    adminApi.getAdminOverviewTrend.mockResolvedValue({ data: TREND });
    adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
    adminApi.listAdminAudit.mockResolvedValue({ data: AUDIT });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(await screen.findByText("▲ ۷")).toBeInTheDocument();
    // No fabricated +∞ percent against an empty previous window.
    expect(screen.queryByText(/٪/)).not.toBeInTheDocument();
  });

  it("Attention Center: real counts, links ONLY to pages that exist", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    // Wait for the real data before asserting (the cards mount as skeletons).
    expect(await screen.findByText("۲")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "تأیید پزشکان" })).toHaveTextContent("۲");
    expect(screen.getByRole("group", { name: "تأیید داروخانه‌ها" })).toHaveTextContent("۱");
    expect(screen.getByRole("group", { name: "تیکت‌های باز پشتیبانی" })).toHaveTextContent("۴");

    // Verification + support queues route to their existing pages…
    expect(
      screen.getByRole("link", { name: "تأیید پزشکان" }),
    ).toHaveAttribute("href", "/admin/verifications");
    expect(
      screen.getByRole("link", { name: "تیکت‌های باز پشتیبانی" }),
    ).toHaveAttribute("href", "/admin/support");
    // …but refills have NO admin page in this repo — the count stays a plain
    // card, never a dead link.
    expect(screen.getByRole("group", { name: "درخواست‌های تمدید دارو" })).toHaveTextContent("۳");
    expect(
      screen.queryByRole("link", { name: "درخواست‌های تمدید دارو" }),
    ).not.toBeInTheDocument();
  });

  it("trend: renders the server's dense series as a chart", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByRole("img", { name: "روند روزانهٔ رویدادها" }),
    ).toBeInTheDocument();
    // The series total for the range is shown (real SUM from the server).
    expect(screen.getByText("مجموع بازه: ۷")).toBeInTheDocument();
  });

  it("trend: an all-zero series is an honest real-zero message, not a hidden chart", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    await screen.findByText("۱۲۰");
    await userEvent.click(screen.getByLabelText("سری داده"));
    await userEvent.click(screen.getByText("نسخه‌ها"));

    expect(
      await screen.findByText("در هیچ روزی از این بازه رویدادی ثبت نشده است (صفرِ واقعی)."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "روند روزانهٔ رویدادها" }),
    ).not.toBeInTheDocument();
  });

  it("health: renders every measured status — including the honest NOT_AVAILABLE", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    // api + database + notifications are all HEALTHY → three سالم chips.
    const healthy = await screen.findAllByText("سالم", {
      selector: ".MuiChip-label",
    });
    expect(healthy).toHaveLength(3);
    // Redis + background_jobs without REDIS_HOST are پیکربندی نشده — never
    // a guessed سالم.
    expect(
      screen.getAllByText("پیکربندی نشده", { selector: ".MuiChip-label" }),
    ).toHaveLength(2);
    // The real database latency is shown.
    expect(screen.getByText("پینگ واقعی: ۳ میلی‌ثانیه")).toBeInTheDocument();
  });

  it("recent activity: real audit rows + the link to the Audit Center", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(await screen.findByText("qa_seed.created")).toBeInTheDocument();
    expect(screen.getByText("user.role_changed")).toBeInTheDocument();
    expect(screen.getByText("موفق")).toBeInTheDocument();
    expect(screen.getByText("ناموفق")).toBeInTheDocument();
    // A null result (read-only events like audit.read) renders NO verdict
    // chip — "ناموفق" would be a lie about an unrecorded result.
    expect(screen.getByText("audit.read")).toBeInTheDocument();
    expect(screen.getAllByText("ناموفق")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "مشاهدهٔ همهٔ رخدادها در مرکز ممیزی" }),
    ).toHaveAttribute("href", "/admin/audit");
  });

  it("recent activity: a 403 is a truthful permission message, not a blank section", async () => {
    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });
    adminApi.getAdminOverviewTrend.mockResolvedValue({ data: TREND });
    adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
    adminApi.listAdminAudit.mockRejectedValue({
      response: { status: 403 },
    });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دسترسی لازم برای مشاهدهٔ رخدادها را ندارید."),
    ).toBeInTheDocument();
  });

  it("recent activity: empty audit trail has an honest empty state", async () => {
    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });
    adminApi.getAdminOverviewTrend.mockResolvedValue({ data: TREND });
    adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
    adminApi.listAdminAudit.mockResolvedValue({
      data: { total: 0, page: 1, limit: 5, items: [] },
    });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByText("هنوز رخدادی در گزارش ممیزی ثبت نشده است."),
    ).toBeInTheDocument();
  });

  it("scoped errors: a failing layer never blanks the rest of the dashboard", async () => {
    adminApi.getAdminOverview.mockRejectedValue(new Error("boom"));
    adminApi.getAdminOverviewTrend.mockRejectedValue(new Error("boom"));
    adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
    adminApi.listAdminAudit.mockResolvedValue({ data: AUDIT });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    // Both failing layers show their own truthful error…
    expect(
      await screen.findAllByText("دریافت نمای کلی ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toHaveLength(1);
    expect(
      screen.getByText("دریافت روند روزانه ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
    // …while the healthy layers still render their real data.
    expect(await screen.findByText("qa_seed.created")).toBeInTheDocument();
    expect(
      screen.getAllByText("سالم", { selector: ".MuiChip-label" }).length,
    ).toBeGreaterThan(0);
  });

  it("retry refetches the failed layer", async () => {
    adminApi.getAdminOverview.mockRejectedValue(new Error("boom"));
    adminApi.getAdminOverviewTrend.mockResolvedValue({ data: TREND });
    adminApi.getAdminOverviewHealth.mockResolvedValue({ data: HEALTH });
    adminApi.listAdminAudit.mockResolvedValue({ data: AUDIT });

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دریافت نمای کلی ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();

    adminApi.getAdminOverview.mockResolvedValue({ data: OVERVIEW });
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("۱۲۰")).toBeInTheDocument();
  });

  it("the range selection drives BOTH the KPI and the trend queries", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });
    await screen.findByText("۱۲۰");

    expect(adminApi.getAdminOverview).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.any(String) }),
    );
    expect(adminApi.getAdminOverviewTrend).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.any(String) }),
    );

    // Switching to ۷ روز re-queries both layers with the new window.
    await userEvent.click(screen.getByLabelText("بازهٔ زمانی"));
    await userEvent.click(screen.getByText("۷ روز گذشته"));

    await screen.findByText("۱۲۰");
    const froms = adminApi.getAdminOverview.mock.calls.map(
      (call) => new Date(call[0].from).getTime(),
    );
    expect(froms).toHaveLength(2);
    expect(froms[1]).toBeGreaterThan(froms[0]);
  });

  it("shows the server's generated_at as the last-updated stamp", async () => {
    mockHappy();

    renderWithAuth(<AdminOverviewPage />, { user: anAdmin() });

    expect(
      await screen.findByText(/آخرین به‌روزرسانی:/),
    ).toBeInTheDocument();
  });
});
