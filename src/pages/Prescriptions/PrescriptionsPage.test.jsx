import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PrescriptionsPage from "./PrescriptionsPage";
import * as prescriptionApi from "../../api/prescriptionApi";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

jest.mock("../../api/prescriptionApi");

const aRow = (id, status = "PENDING") => ({
  prescription_id: id,
  patient_id: "p-" + id,
  doctor_name: "دکتر تست",
  prescription_date: "2026-09-01",
  status,
  items: [{}, {}],
});

describe("PrescriptionsPage (truthful states over the real data layer)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("loading state renders while the request is in flight", async () => {
    let resolveFetch;
    prescriptionApi.searchPharmacistPrescriptions.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
    );

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    await act(async () => {
      resolveFetch({ data: [] });
    });
  });

  it("success renders contract-shaped rows", async () => {
    prescriptionApi.searchPharmacistPrescriptions.mockResolvedValue({
      data: [aRow("abc")],
    });

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(await screen.findByText(/دکتر تست/)).toBeInTheDocument();
    expect(screen.getByText("#abc")).toBeInTheDocument();
  });

  it("empty response renders the honest empty state (no fake rows)", async () => {
    prescriptionApi.searchPharmacistPrescriptions.mockResolvedValue({
      data: [],
    });

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(await screen.findByText("نسخه‌ای یافت نشد")).toBeInTheDocument();
  });

  it("failure renders an error with retry, and retry recovers", async () => {
    prescriptionApi.searchPharmacistPrescriptions
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: [aRow("fixed")] });

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(
      await screen.findByText(/دریافت نسخه‌ها ناموفق بود/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText("تلاش مجدد"));

    expect(await screen.findByText("#fixed")).toBeInTheDocument();
    expect(prescriptionApi.searchPharmacistPrescriptions).toHaveBeenCalledTimes(2);
  });

  it("never renders fabricated approval actions for prescriptions", async () => {
    prescriptionApi.searchPharmacistPrescriptions.mockResolvedValue({
      data: [aRow("abc")],
    });

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(await screen.findByText("#abc")).toBeInTheDocument();
    // Prescriptions have no approve/reject/confirm actions on this contract.
    expect(screen.queryByText(/تأیید|تایید/)).not.toBeInTheDocument();
    expect(screen.queryByText(/رد/)).not.toBeInTheDocument();
  });
});


describe("PrescriptionsPage — Phase-2 vocabulary + safe projection columns", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("the status filter offers ONLY the real DB statuses — no invented APPROVED/CONFIRMED/DISPENSED", async () => {
    prescriptionApi.searchPharmacistPrescriptions.mockResolvedValue({ data: [] });
    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    const select = await screen.findByRole("combobox", { name: /فیلتر وضعیت/ });
    // eslint-disable-next-line testing-library/no-unnecessary-act -- MUI Select opens its menu asynchronously
    await act(async () => {
      userEvent.click(select);
    });

    const options = (await screen.findAllByRole("option")).map((o) =>
      o.textContent.trim(),
    );
    // همه + the 7 DB-pinned statuses (CHK_prescription_status_valid), Persian labels
    expect(options).toEqual([
      "همه وضعیت‌ها",
      "در انتظار",
      "پذیرفته‌شده",
      "ردشده",
      "تبدیل‌شده",
      "لغوشده",
      "منقضی‌شده",
      "تحویل‌شده",
    ]);
    for (const invented of ["Approved", "Confirmed", "Dispensed", "تأییدشده"]) {
      expect(options).not.toContain(invented);
    }
  });

  it("rows show the safe connection identity (patient_ref) and a real medication summary", async () => {
    prescriptionApi.searchPharmacistPrescriptions.mockResolvedValue({
      data: [
        {
          prescription_id: "abc",
          patient_ref: "abcd1234",
          doctor_name: "دکتر تست",
          prescription_date: "2026-09-01",
          status: "FILLED",
          items: [
            { medication_name: "متفورمین ۵۰۰", quantity: 30 },
            { medication_name: "وارفارین ۵", quantity: 10 },
            { medication_name: "آسپرین ۸۰", quantity: 5 },
          ],
        },
      ],
    });

    renderWithAuth(<PrescriptionsPage />, { user: aPharmacistUser() });

    expect(await screen.findByText("abcd1234")).toBeInTheDocument();
    expect(screen.getByText("تحویل‌شده")).toBeInTheDocument();
    // first two names + an honest "and N more" — never a fabricated full list
    expect(
      screen.getByText(/متفورمین ۵۰۰، وارفارین ۵ و ۱ قلم دیگر/),
    ).toBeInTheDocument();
  });
});
