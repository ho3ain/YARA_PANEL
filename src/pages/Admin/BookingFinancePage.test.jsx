import { screen } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import BookingFinancePage from "./BookingFinancePage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listOpsPayouts: jest.fn(),
    listCommissions: jest.fn(),
    processPayout: jest.fn(),
    confirmPayout: jest.fn(),
    releasePayoutHold: jest.fn(),
  },
}));

const ADMIN_USER = aPharmacistUser({
  role: "admin",
  permissions: ["booking.operations.read", "booking.operations.manage"],
});

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.listOpsPayouts.mockResolvedValue({
    items: [
      {
        payout_id: "po-1",
        provider_user_id: "prov-1",
        amount_minor: 350000,
        status: "ELIGIBLE",
        hold_reason: null,
        payment_reference: null,
      },
      {
        payout_id: "po-2",
        provider_user_id: "prov-2",
        amount_minor: 100000,
        status: "PAID",
        hold_reason: null,
        payment_reference: "REF-123",
      },
    ],
    total: 2,
  });
  bookingApi.listCommissions.mockResolvedValue({ items: [], total: 0 });
});

test("renders payouts with status chips", async () => {
  renderWithAuth(<BookingFinancePage />, { user: ADMIN_USER });

  expect(await screen.findByText("واجد شرایط")).toBeInTheDocument();
  expect(await screen.findByText("پرداخت شده")).toBeInTheDocument();
  expect(bookingApi.listOpsPayouts).toHaveBeenCalledWith({
    status: undefined,
    limit: 100,
  });
});
