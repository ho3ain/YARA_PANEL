import { screen } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import BookingOperationsPage from "./BookingOperationsPage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listOpsBookings: jest.fn(),
    expireHolds: jest.fn(),
  },
}));

const ADMIN_USER = aPharmacistUser({
  role: "admin",
  permissions: ["booking.operations.read", "booking.operations.manage"],
});

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.listOpsBookings.mockResolvedValue({
    items: [
      {
        booking_id: "bk-1",
        booking_number: "BK-2026-AAAA1111",
        patient_user_id: "pat-1",
        provider_user_id: "prov-1",
        service_type_key: "text_consultation",
        status: "HELD",
        hold_expires_at: "2026-11-14T12:00:00.000Z",
        created_at: "2026-11-14T11:50:00.000Z",
      },
      {
        booking_id: "bk-2",
        booking_number: "BK-2026-BBBB2222",
        patient_user_id: "pat-2",
        provider_user_id: "prov-1",
        service_type_key: "text_consultation",
        status: "CONFIRMED",
        hold_expires_at: null,
        created_at: "2026-11-14T11:40:00.000Z",
      },
    ],
    total: 2,
  });
});

test("renders booking operations list with status chips", async () => {
  renderWithAuth(<BookingOperationsPage />, { user: ADMIN_USER });

  expect(await screen.findByText("BK-2026-AAAA1111")).toBeInTheDocument();
  expect(await screen.findByText("BK-2026-BBBB2222")).toBeInTheDocument();
  expect(await screen.findByText("رزرو موقت")).toBeInTheDocument();
  expect(await screen.findByText("تأیید شده")).toBeInTheDocument();
  expect(bookingApi.listOpsBookings).toHaveBeenCalledWith({
    status: undefined,
    limit: 100,
  });
});

test("renders pending, rejected, and no-show lifecycle chips", async () => {
  bookingApi.listOpsBookings.mockResolvedValue({
    items: [
      { booking_id: "bk-pending", booking_number: "BK-PENDING", status: "PENDING_CONFIRMATION" },
      { booking_id: "bk-rejected", booking_number: "BK-REJECTED", status: "REJECTED" },
      { booking_id: "bk-no-show", booking_number: "BK-NO-SHOW", status: "NO_SHOW" },
    ],
    total: 3,
  });
  renderWithAuth(<BookingOperationsPage />, { user: ADMIN_USER });

  expect(await screen.findByText("در انتظار تأیید پزشک")).toBeInTheDocument();
  expect(screen.getByText("رد شده")).toBeInTheDocument();
  expect(screen.getByText("عدم مراجعه بیمار")).toBeInTheDocument();
});

test("shows empty state when no bookings", async () => {
  bookingApi.listOpsBookings.mockResolvedValue({ items: [], total: 0 });
  renderWithAuth(<BookingOperationsPage />, { user: ADMIN_USER });

  expect(await screen.findByText("رزروی یافت نشد")).toBeInTheDocument();
});
