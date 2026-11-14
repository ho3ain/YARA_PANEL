import { screen } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import BookingPolicyPage from "./BookingPolicyPage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listPolicies: jest.fn(),
    createPolicyVersion: jest.fn(),
    activatePolicy: jest.fn(),
  },
}));

const ADMIN_USER = aPharmacistUser({
  role: "admin",
  permissions: ["booking.operations.read", "booking.operations.manage"],
});

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.listPolicies.mockResolvedValue([
    {
      policy_id: "cp-1",
      version: 1,
      active: false,
      validation_status: "pending",
      approval_status: "awaiting_product_approval",
      effective_from: null,
    },
  ]);
});

test("renders policy versions with approval status", async () => {
  renderWithAuth(<BookingPolicyPage />, { user: ADMIN_USER });

  expect(
    await screen.findByText("awaiting_product_approval"),
  ).toBeInTheDocument();
  expect(await screen.findByText("غیرفعال")).toBeInTheDocument();
  expect(bookingApi.listPolicies).toHaveBeenCalledWith("cancellation");
});
