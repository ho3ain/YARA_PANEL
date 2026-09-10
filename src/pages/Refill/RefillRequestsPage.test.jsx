import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import RefillRequestsPage from "./RefillRequestsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aPharmacist = () =>
  aPharmacistUser({ role: "pharmacist", permissions: [] });

const REFILLS = [
  {
    id: "r-1",
    patient_medication_id: "pm-1",
    pharmacy_id: "p-1",
    status: "PENDING",
    created_at: "2026-09-01T00:00:00Z",
  },
];

describe("RefillRequestsPage — OPS-060 reject requires a reason", () => {
  afterEach(() => jest.resetAllMocks());

  it("reject opens a MANDATORY-reason dialog; confirm stays disabled while the reason is blank", async () => {
    const mutateAsync = jest.fn().mockResolvedValue({});
    jest.spyOn(hooks, "usePharmacistRefills").mockReturnValue({
      data: REFILLS,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    });
    jest.spyOn(hooks, "useRefillLifecycleMutation").mockReturnValue({
      mutateAsync,
      isPending: false,
    });

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    await userEvent.click(await screen.findByRole("button", { name: "Reject" }));

    const dialog = screen.getByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "رد درخواست" });
    expect(confirm).toBeDisabled();

    await userEvent.type(
      within(dialog).getByLabelText(/دلیل رد درخواست/i),
      "دارو موجود نیست",
    );
    expect(confirm).toBeEnabled();

    await userEvent.click(confirm);
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        action: "reject",
        id: "r-1",
        reason: "دارو موجود نیست",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("a 409 REFILL_CHANGED is surfaced honestly and the queue is refreshed — never a fabricated success", async () => {
    const refetch = jest.fn();
    const conflict = Object.assign(new Error("conflict"), {
      response: { data: { error_code: "REFILL_CHANGED" } },
    });
    const mutateAsync = jest.fn().mockRejectedValue(conflict);
    jest.spyOn(hooks, "usePharmacistRefills").mockReturnValue({
      data: REFILLS,
      isPending: false,
      isError: false,
      refetch,
    });
    jest.spyOn(hooks, "useRefillLifecycleMutation").mockReturnValue({
      mutateAsync,
      isPending: false,
    });

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    // approve is a direct one-click action (note is optional)
    await userEvent.click(await screen.findByRole("button", { name: "Approve" }));

    await screen.findByText(/تغییر کرده است؛ فهرست تازه‌سازی شد/);
    expect(refetch).toHaveBeenCalled();
  });
});
