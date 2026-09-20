import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PrescriptionDetailsPage from "./PrescriptionDetailsPage";
import * as hooks from "../../api/hooks";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

/**
 * جزئیات نسخه — Phase-2 pins (PHR-004, task §13/§26/§56/§59).
 *
 * The detail surface must (a) read the SCOPED pharmacist endpoint through the
 * real hook seam, (b) render only the real DB status vocabulary, (c) offer NO
 * approve/reject/confirm actions on a prescription — ever — and (d) keep
 * 404 (not yours / not found) and transport failure as distinct honest states.
 */
jest.mock("../../api/hooks");

const A_ROW = {
  prescription_id: "11111111-2222-3333-4444-555555555555",
  patient_id: "p-1",
  patient_ref: "abcd1234",
  pharmacist_id: "ph-1",
  pharmacy_id: "pc-1",
  prescription_date: "2026-09-01",
  doctor_name: "دکتر سمیعی",
  doctor_license: "MD-123",
  notes: "بعد از غذا",
  status: "PENDING",
  created_at: "2026-09-01T08:00:00Z",
  updated_at: "2026-09-01T08:00:00Z",
  items: [
    {
      prescription_item_id: "it-1",
      medication_id: "m-1",
      medication_name: "متفورمین ۵۰۰",
      custom_name: null,
      quantity: 30,
      dosage: "1 tab",
      duration: "10 روز",
      instructions: "بعد از غذا",
      is_filled: false,
      filled_quantity: 0,
    },
  ],
};

function mockDetail(overrides = {}) {
  const refetch = jest.fn();
  jest.spyOn(hooks, "usePharmacistPrescriptionDetail").mockReturnValue({
    data: A_ROW,
    isPending: false,
    isError: false,
    error: null,
    refetch,
    ...overrides,
  });
  return { refetch };
}

function renderPage() {
  return renderWithAuth(<PrescriptionDetailsPage />, {
    user: aPharmacistUser(),
    route: "/pharmacy/prescriptions/11111111-2222-3333-4444-555555555555",
  });
}

describe("PrescriptionDetailsPage (Phase-2 — scoped, truthful, action-free)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("renders the real projection: status in the DB vocabulary, safe patient ref, real item schedule", async () => {
    mockDetail();
    renderPage();

    expect(screen.getByText("در انتظار")).toBeInTheDocument(); // PENDING, Persian
    expect(screen.getByText("abcd1234")).toBeInTheDocument(); // patient_ref, no PII
    expect(screen.getByText("دکتر سمیعی")).toBeInTheDocument();
    expect(screen.getByText("متفورمین ۵۰۰")).toBeInTheDocument();
    expect(screen.getByText("1 tab")).toBeInTheDocument();
    expect(screen.getByText("۳۰")).toBeInTheDocument(); // fa digits
    expect(screen.getByText("تحویل‌نشده")).toBeInTheDocument();
  });

  it("offers NO approve/reject/confirm actions on a prescription (those live on the refill queue only)", () => {
    mockDetail();
    renderPage();

    expect(
      screen.queryByRole("button", { name: /تأیید|تایید/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /رد/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /تحویل|confirm|dispense/i }),
    ).not.toBeInTheDocument();
    // the only buttons are navigation
    expect(
      screen.getByRole("button", { name: "بازگشت به فهرست" }),
    ).toBeInTheDocument();
  });

  it("renders no fabricated status-history section (the contract has no such data)", () => {
    mockDetail();
    renderPage();

    expect(screen.queryByText(/تاریخچه/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Status History/i)).not.toBeInTheDocument();
  });

  it("a 404 is the honest not-found/no-access state — no retry theater, no fabricated row", () => {
    mockDetail({
      data: null,
      isError: true,
      error: { status: 404, code: "NOT_FOUND", message: "Prescription not found" },
    });
    renderPage();

    expect(
      screen.getByText(/نسخه یافت نشد یا به این حساب دسترسی ندارد/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تلاش مجدد" })).not.toBeInTheDocument();
    expect(screen.queryByText("متفورمین ۵۰۰")).not.toBeInTheDocument();
  });

  it("a transport failure is a distinct error state WITH retry, and retry re-asks the server", async () => {
    const { refetch } = mockDetail({
      data: null,
      isError: true,
      error: { status: 500, code: "INTERNAL_ERROR", message: "boom" },
    });
    renderPage();

    expect(
      screen.getByText(/دریافت جزئیات نسخه ناموفق بود/),
    ).toBeInTheDocument();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- retry triggers a refetch
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    });
    expect(refetch).toHaveBeenCalled();
  });

  it("loading is an explicit spinner (never an empty shell or a fake row)", () => {
    mockDetail({ data: null, isPending: true });
    renderPage();

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.queryByText("متفورمین ۵۰۰")).not.toBeInTheDocument();
  });
});
