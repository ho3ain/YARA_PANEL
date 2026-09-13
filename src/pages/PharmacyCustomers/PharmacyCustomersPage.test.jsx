import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyCustomersPage from "./PharmacyCustomersPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as pharmacyCustomerApi from "../../api/pharmacyCustomerApi";

jest.mock("../../api/pharmacyCustomerApi");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

const LIST_PAYLOAD = {
  pharmacy_id: "ph-1",
  total: 12,
  page: 1,
  limit: 10,
  customers: [
    {
      patient_id: "11111111-1111-1111-1111-111111111111",
      first_name: "علی",
      last_name: "رضایی",
      prescription_count: 4,
      first_prescription_at: "2026-01-15T00:00:00Z",
      last_prescription_at: "2026-09-01T00:00:00Z",
      refill_request_count: 2,
      last_refill_request_at: "2026-09-02T00:00:00Z",
    },
    {
      patient_id: "22222222-2222-2222-2222-222222222222",
      first_name: "مریم",
      last_name: "کاظمی",
      prescription_count: 1,
      first_prescription_at: "2026-03-02T00:00:00Z",
      last_prescription_at: "2026-03-02T00:00:00Z",
      refill_request_count: 0,
      last_refill_request_at: null,
    },
  ],
};

function mockList(payload = LIST_PAYLOAD) {
  return jest
    .spyOn(pharmacyCustomerApi, "getPharmacyCustomers")
    .mockResolvedValue({ data: payload });
}

describe("PharmacyCustomersPage — OPS-072 (canonical customers projection)", () => {
  afterEach(() => jest.resetAllMocks());

  it("renders EXACTLY the server rows and totals — no invented customers or counts", async () => {
    const spy = mockList();

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    expect(await screen.findByText(/علی رضایی/)).toBeInTheDocument();
    expect(screen.getByText(/مریم کاظمی/)).toBeInTheDocument();
    // the totals row is the SERVER's page/total, not a client guess
    expect(screen.getByText(/صفحه 1 از 2 — مجموع 12/)).toBeInTheDocument();
    // exactly one request with the default server pagination params
    expect(spy).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it("pagination is SERVER-side: the next button requests the next page from the backend", async () => {
    const spy = mockList();

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    await screen.findByText(/علی رضایی/);
    await userEvent.click(screen.getByRole("button", { name: "صفحه بعد" }));

    await waitFor(() => expect(spy).toHaveBeenLastCalledWith({ page: 2, limit: 10 }));
  });

  it("a 403 (missing pharmacy.customer.pii.read) is stated truthfully — not a generic error", async () => {
    jest.spyOn(pharmacyCustomerApi, "getPharmacyCustomers").mockRejectedValue(
      Object.assign(new Error("forbidden"), { status: 403 }),
    );

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    expect(
      await screen.findByText(/مجوز pharmacy.customer.pii.read لازم است/),
    ).toBeInTheDocument();
  });

  it("a network failure offers retry — and no rows are fabricated while it fails", async () => {
    const spy = jest
      .spyOn(pharmacyCustomerApi, "getPharmacyCustomers")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: LIST_PAYLOAD });

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    expect(
      await screen.findByText(/دریافت فهرست مشتریان ناموفق بود/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/علی رضایی/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText(/علی رضایی/)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("an empty pharmacy shows the truthful empty state (no placeholder rows)", async () => {
    mockList({
      pharmacy_id: "ph-1",
      total: 0,
      page: 1,
      limit: 10,
      customers: [],
    });

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    expect(
      await screen.findByText(/هنوز مشتری‌ای در این داروخانه ثبت نشده است/),
    ).toBeInTheDocument();
  });

  it("every row links to its REAL detail route (no dead drill-down)", async () => {
    mockList();

    renderWithAuth(<PharmacyCustomersPage />, { user: aPharmacist() });

    const row = (await screen.findAllByRole("row")).find((r) =>
      within(r).queryByText(/علی رضایی/),
    );
    expect(row).toBeDefined();
    expect(
      within(row).getByRole("link", { name: "پرونده" }),
    ).toHaveAttribute(
      "href",
      "/pharmacy/customers/11111111-1111-1111-1111-111111111111",
    );
  });
});
