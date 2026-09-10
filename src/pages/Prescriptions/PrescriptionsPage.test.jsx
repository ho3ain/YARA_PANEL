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

