import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Route, Routes } from "react-router-dom";

import PharmacyCustomerDetailPage from "./PharmacyCustomerDetailPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as pharmacyCustomerApi from "../../api/pharmacyCustomerApi";

jest.mock("../../api/pharmacyCustomerApi");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

const PATIENT_ID = "33333333-3333-3333-3333-333333333333";

const DETAIL_PAYLOAD = {
  pharmacy_id: "ph-1",
  customer: {
    patient_id: PATIENT_ID,
    first_name: "علی",
    last_name: "رضایی",
    patient_since: "2026-01-15T00:00:00Z",
  },
  prescriptions: {
    total: 4,
    recent: [
      { prescription_id: "aaaaaaaa-0000-0000-0000-000000000001", status: "ACCEPTED", created_at: "2026-09-01T10:00:00Z" },
    ],
  },
  refills: {
    total: 3,
    by_status: { PENDING: 1, FULFILLED: 2 },
    recent: [
      { id: "bbbbbbbb-0000-0000-0000-000000000009", status: "PENDING", created_at: "2026-09-05T08:00:00Z" },
    ],
  },
};

/** production parity: the page mounts under its REAL route (useParams works) */
function renderDetailRoute() {
  // renderWithAuth ALREADY wraps a MemoryRouter (initialEntries=[route]);
  // adding the Routes tree here gives useParams its real match.
  return renderWithAuth(
    <Routes>
      <Route
        path="/pharmacy/customers/:patientId"
        element={<PharmacyCustomerDetailPage />}
      />
    </Routes>,
    { user: aPharmacist(), route: `/pharmacy/customers/${PATIENT_ID}` },
  );
}

describe("PharmacyCustomerDetailPage — OPS-072 (L0/L1 truthful file)", () => {
  afterEach(() => jest.resetAllMocks());

  it("renders exactly the L0 identity + L1 pharmacy-scoped activity the server authorized", async () => {
    const spy = jest
      .spyOn(pharmacyCustomerApi, "getPharmacyCustomer")
      .mockResolvedValue({ data: DETAIL_PAYLOAD });

    renderDetailRoute();

    expect(await screen.findByText(/پرونده مشتری: علی رضایی/)).toBeInTheDocument();
    expect(screen.getByText(/نسخه‌های این داروخانه: 4/)).toBeInTheDocument();
    expect(screen.getByText(/درخواست‌های تمدید: 3/)).toBeInTheDocument();
    // the refill status chips carry the SERVER counts verbatim
    expect(screen.getByText("در انتظار رسیدگی: 1")).toBeInTheDocument();
    expect(screen.getByText("تحویل‌شده: 2")).toBeInTheDocument();
    // exactly one request, keyed by the route param
    expect(spy).toHaveBeenCalledWith(PATIENT_ID);
  });

  it("404 means «not a customer of this pharmacy» — stated, with a real way back", async () => {
    jest.spyOn(pharmacyCustomerApi, "getPharmacyCustomer").mockRejectedValue(
      Object.assign(new Error("not found"), { status: 404 }),
    );

    renderDetailRoute();

    expect(
      await screen.findByText(/مشتری این داروخانه نیست یا وجود ندارد/),
    ).toBeInTheDocument();
    expect(screen.getByText("بازگشت به فهرست مشتریان")).toHaveAttribute(
      "href",
      "/pharmacy/customers",
    );
  });

  it("a generic failure shows retry, never a fabricated file", async () => {
    const spy = jest
      .spyOn(pharmacyCustomerApi, "getPharmacyCustomer")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: DETAIL_PAYLOAD });

    renderDetailRoute();

    expect(await screen.findByText(/دریافت پرونده مشتری ناموفق بود/)).toBeInTheDocument();
    expect(screen.queryByText(/علی رضایی/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText(/علی رضایی/)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
