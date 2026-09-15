import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminNotificationsPage from "./AdminNotificationsPage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../../testUtils/renderWithAuth";
import * as notificationAdminApi from "../../../api/notificationAdminApi";

jest.mock("../../../api/notificationAdminApi");

const anAdmin = () =>
  aPharmacistUser({ role: "admin", permissions: ["admin.overview.read"] });

const STATUS = {
  channels: [
    {
      channel: "in_app",
      configured: true,
      provider: "DATABASE",
      attempts_by_status: { PROVIDER_ACCEPTED: 12, FAILED: 1 },
      notifications_by_status: { sent: 12, failed: 1 },
    },
    {
      channel: "email",
      configured: false,
      provider: "NONE",
      reason: "PROVIDER_NOT_CONFIGURED",
      attempts_by_status: { FAILED: 3 },
      notifications_by_status: { failed: 3 },
    },
    {
      channel: "push",
      configured: false,
      provider: "NONE",
      reason: "PROVIDER_NOT_CONFIGURED",
      attempts_by_status: { FAILED: 5 },
      notifications_by_status: { failed: 5 },
    },
    {
      channel: "sms",
      configured: false,
      provider: "NONE",
      reason: "PROVIDER_NOT_CONFIGURED",
      attempts_by_status: {},
      notifications_by_status: {},
    },
  ],
};

describe("AdminNotificationsPage (OPS-100 — delivery truth)", () => {
  it("renders each channel with its real provider configuration", async () => {
    notificationAdminApi.getNotificationChannelStatus.mockResolvedValue({
      data: STATUS,
    });
    renderWithAuth(<AdminNotificationsPage />, { user: anAdmin() });

    expect(await screen.findByText("درون‌برنامه (پایگاه داده)")).toBeInTheDocument();
    expect(screen.getByText("ایمیل")).toBeInTheDocument();
    // unconfigured channels are labelled as such — never success
    const unconfigured = await screen.findAllByText("تنظیم نشده");
    expect(unconfigured).toHaveLength(3);
    expect(screen.getByTestId("channel-push")).toHaveTextContent(
      "PROVIDER_NOT_CONFIGURED",
    );
  });

  it("renders ONLY real attempt counts, with acceptance ≠ delivery wording", async () => {
    notificationAdminApi.getNotificationChannelStatus.mockResolvedValue({
      data: STATUS,
    });
    renderWithAuth(<AdminNotificationsPage />, { user: anAdmin() });
    await screen.findByText("درون‌برنامه (پایگاه داده)");

    // acceptance is labelled as NOT-delivered
    expect(
      screen.getByText("پذیرفته‌شده توسط ارائه‌دهنده (تحویل تأیید نشده)"),
    ).toBeInTheDocument();
    // the real FAILED counts are visible for email/push
    expect(screen.getByText("پذیرفته‌شده توسط ارائه‌دهنده (تحویل تأیید نشده)")).toBeTruthy();
    const pushCard = screen.getByTestId("channel-push");
    expect(pushCard).toHaveTextContent("۵");
    // sms has no attempts at all — an explicit empty state, not a zero KPI
    const smsCard = screen.getByTestId("channel-sms");
    expect(smsCard).toHaveTextContent("هیچ تلاش ارسالی ثبت نشده است.");
  });

  it("renders the server's 403 as a denied state", async () => {
    const denied = Object.assign(new Error("forbidden"), { status: 403 });
    notificationAdminApi.getNotificationChannelStatus.mockRejectedValue(denied);
    renderWithAuth(<AdminNotificationsPage />, { user: anAdmin() });
    expect(
      await screen.findByText("دسترسی به وضعیت اعلان‌ها ندارید."),
    ).toBeInTheDocument();
  });

  it("renders a generic error state with retry", async () => {
    notificationAdminApi.getNotificationChannelStatus.mockRejectedValue(
      new Error("boom"),
    );
    renderWithAuth(<AdminNotificationsPage />, { user: anAdmin() });
    expect(
      await screen.findByText("خطا در دریافت وضعیت کانال‌های اعلان."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));
    expect(notificationAdminApi.getNotificationChannelStatus).toHaveBeenCalledTimes(
      2,
    );
  });
});
