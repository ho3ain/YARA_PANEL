import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import MedicationSelector from "./MedicationSelector";
import * as medicationApi from "../../api/medicationApi";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

/**
 * MedicationSelector — Phase-2 contract pins.
 *
 * The catalog search parameter is `q` (ListMedicationsQueryDto). The previous
 * version sent `search`, which the backend whitelist silently dropped — every
 * "search" returned the same unfiltered page (a fake capability). Identity is
 * `medication_id` (the previous `medication.id` never existed on the entity).
 */
jest.mock("../../api/medicationApi");

const CATALOG = [
  {
    medication_id: "m-1",
    name: "متفورمین",
    strength: "500mg",
    dosage_form: "tablet",
  },
];

function renderSelector(props = {}) {
  return renderWithAuth(
    <MedicationSelector value={null} onChange={jest.fn()} {...props} />,
    { user: aPharmacistUser() },
  );
}

describe("MedicationSelector (real catalog search contract)", () => {
  beforeEach(() => jest.resetAllMocks());

  it("searches with the REAL `q` parameter (never the silently-dropped `search`)", async () => {
    medicationApi.listMedications.mockResolvedValue({
      data: { items: CATALOG, total: 1 },
    });
    renderSelector();

    userEvent.type(screen.getByLabelText("دارو"), "متفورمین");

    await waitFor(
      () => expect(medicationApi.listMedications).toHaveBeenCalled(),
      { timeout: 2000 },
    );
    const call = medicationApi.listMedications.mock.calls.at(-1)[0];
    expect(call).toEqual({ q: "متفورمین", limit: 10 });
    expect(call).not.toHaveProperty("search");

    expect(await screen.findByText(/متفورمین — 500mg — tablet/)).toBeInTheDocument();
  });

  it("does not fire a request for fewer than 2 characters (no request spam)", async () => {
    medicationApi.listMedications.mockResolvedValue({ data: { items: [] } });
    renderSelector();

    userEvent.type(screen.getByLabelText("دارو"), "م");

    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(medicationApi.listMedications).not.toHaveBeenCalled();
  });

  it("a failed catalog search is honest — it never pretends the result set is empty-by-truth", async () => {
    medicationApi.listMedications.mockRejectedValue(new Error("network"));
    renderSelector();

    userEvent.type(screen.getByLabelText("دارو"), "متفورمین");

    expect(
      await screen.findByText(/جست‌وجوی دارو ناموفق بود/, {}, { timeout: 2500 }),
    ).toBeInTheDocument();
  });

  it("emits the full catalog row so identity is medication_id", async () => {
    medicationApi.listMedications.mockResolvedValue({
      data: { items: CATALOG },
    });
    const onChange = jest.fn();
    renderSelector({ onChange });

    userEvent.type(screen.getByLabelText("دارو"), "متفورمین");
    const option = await screen.findByText(/متفورمین — 500mg — tablet/);
    userEvent.click(option);

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)[0]).toEqual(
      expect.objectContaining({ medication_id: "m-1" }),
    );
  });
});
