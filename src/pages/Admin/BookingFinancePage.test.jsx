import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import BookingFinancePage from "./BookingFinancePage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listOpsPayouts: jest.fn(),
    listOpsTransactions: jest.fn(),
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
  bookingApi.listOpsTransactions.mockResolvedValue({ items: [], total: 0 });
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

test("renders refund/reconciliation states and sends transaction filters", async () => {
  bookingApi.listOpsTransactions.mockResolvedValue({
    items: [
      {
        intent_id: "intent-partial",
        payment_reference: "PAY-PARTIAL",
        booking_number: "BK-PARTIAL",
        gateway: "wallet",
        amount_minor: 100000,
        status: "PARTIALLY_REFUNDED",
      },
      {
        intent_id: "intent-review",
        payment_reference: "PAY-REVIEW",
        booking_number: "BK-REVIEW",
        gateway: "wallet",
        amount_minor: 100000,
        status: "RECONCILIATION_REQUIRED",
      },
    ],
    total: 2,
  });
  renderWithAuth(<BookingFinancePage />, { user: ADMIN_USER });

  await userEvent.click(
    screen.getByRole("tab", { name: "تراکنش‌های پرداخت و درگاه" }),
  );
  expect(await screen.findByText("استرداد جزئی")).toBeInTheDocument();
  expect(screen.getByText("نیازمند بازبینی")).toBeInTheDocument();
  await waitFor(() =>
    expect(bookingApi.listOpsTransactions).toHaveBeenCalledWith({
      status: undefined,
      gateway: undefined,
      search: undefined,
      limit: 100,
    }),
  );

  await userEvent.click(screen.getByLabelText("وضعیت تراکنش"));
  await userEvent.click(
    await screen.findByRole("option", { name: "استرداد جزئی" }),
  );
  await waitFor(() =>
    expect(bookingApi.listOpsTransactions).toHaveBeenCalledWith({
      status: "PARTIALLY_REFUNDED",
      gateway: undefined,
      search: undefined,
      limit: 100,
    }),
  );
});
