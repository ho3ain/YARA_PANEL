import { screen, waitFor } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import SchedulingPage from "./SchedulingPage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listAvailability: jest.fn(),
    generateSlots: jest.fn(),
    replaceExceptions: jest.fn(),
  },
}));

const ADMIN_USER = aPharmacistUser({
  role: "admin",
  permissions: ["booking.operations.read", "booking.operations.manage"],
});

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.listAvailability.mockResolvedValue([
    {
      slot_id: "slot-1",
      provider_user_id: "prov-1",
      starts_at: "2026-11-16T08:00:00.000Z",
      ends_at: "2026-11-16T08:30:00.000Z",
      status: "AVAILABLE",
      capacity_total: 1,
      capacity_reserved: 0,
      remaining_capacity: 1,
      provider_timezone: "Asia/Tehran",
      display_starts_at: "2026-11-16T11:30:00+03:30",
      display_ends_at: "2026-11-16T12:00:00+03:30",
      display_timezone: "Asia/Tehran",
    },
  ]);
});

test("renders scheduling page header and provider input", async () => {
  renderWithAuth(<SchedulingPage />, { user: ADMIN_USER });

  expect(screen.getByText("زمان‌بندی و ظرفیت")).toBeInTheDocument();
  expect(screen.getByLabelText("شناسه ارائه‌دهنده")).toBeInTheDocument();
  expect(screen.getByText("تولید اسلات")).toBeInTheDocument();
});
