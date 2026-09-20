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
  {
    id: "r-2",
    patient_medication_id: "pm-2",
    pharmacy_id: "p-1",
    status: "APPROVED",
    created_at: "2026-09-02T00:00:00Z",
  },
  {
    id: "r-3",
    patient_medication_id: "pm-3",
    pharmacy_id: "p-1",
    status: "FULFILLED",
    created_at: "2026-09-03T00:00:00Z",
  },
  {
    id: "r-4",
    patient_medication_id: "pm-4",
    pharmacy_id: "p-1",
    status: "REJECTED",
    created_at: "2026-09-04T00:00:00Z",
  },
];

// NOTE: to simulate "no data at all" pass data: null (an explicit undefined
// would trigger the REFILLS default and silently fake a populated queue).
function mockQueue({ data = REFILLS, isPending = false, isError = false, refetch = jest.fn() } = {}) {
  jest.spyOn(hooks, "usePharmacistRefills").mockReturnValue({
    data,
    isPending,
    isError,
    refetch,
  });
  const mutateAsync = jest.fn().mockResolvedValue({});
  jest.spyOn(hooks, "useRefillLifecycleMutation").mockReturnValue({
    mutateAsync,
    isPending: false,
  });
  return { mutateAsync, refetch };
}

describe("RefillRequestsPage — OPS-071 (status-driven, truthful queue)", () => {
  afterEach(() => jest.resetAllMocks());

  it("actions exist ONLY where the status allows: PENDING → approve/reject, APPROVED → fulfill/reject", () => {
    mockQueue();

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const pendingCard = screen.getByRole("group", { name: /درخواست تمدید #r-1/ });
    expect(within(pendingCard).getByRole("button", { name: "تأیید" })).toBeInTheDocument();
    expect(within(pendingCard).getByRole("button", { name: "رد" })).toBeInTheDocument();

    const approvedCard = screen.getByRole("group", { name: /درخواست تمدید #r-2/ });
    expect(within(approvedCard).getByRole("button", { name: "ثبت تحویل" })).toBeInTheDocument();
    expect(within(approvedCard).getByRole("button", { name: "رد" })).toBeInTheDocument();
  });

  it("a FULFILLED request NEVER renders an Approve (or any) action — terminal means terminal in the UI", () => {
    mockQueue();

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const fulfilledCard = screen.getByRole("group", { name: /درخواست تمدید #r-3/ });
    expect(within(fulfilledCard).queryByRole("button", { name: "تأیید" })).toBeNull();
    expect(within(fulfilledCard).queryByRole("button", { name: "ثبت تحویل" })).toBeNull();
    expect(within(fulfilledCard).queryByRole("button", { name: "رد" })).toBeNull();
    expect(within(fulfilledCard).getByText(/قابل تغییر نیست/)).toBeInTheDocument();
  });

  it("a REJECTED request renders no actions either (terminal)", () => {
    mockQueue();

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const rejectedCard = screen.getByRole("group", { name: /درخواست تمدید #r-4/ });
    expect(within(rejectedCard).queryByRole("button", { name: "تأیید" })).toBeNull();
    expect(within(rejectedCard).queryByRole("button", { name: "رد" })).toBeNull();
  });

  it("the status tab drives the hook argument (server-side filter, no client-side remix)", async () => {
    mockQueue();

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    expect(hooks.usePharmacistRefills).toHaveBeenCalledWith("ALL");
    await userEvent.click(screen.getByRole("tab", { name: "در انتظار رسیدگی" }));
    expect(hooks.usePharmacistRefills).toHaveBeenLastCalledWith("PENDING");
  });

  it("reject opens a MANDATORY-reason dialog; confirm stays disabled while the reason is blank", async () => {
    const { mutateAsync } = mockQueue();

    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const pendingCard = screen.getByRole("group", { name: /درخواست تمدید #r-1/ });
    await userEvent.click(within(pendingCard).getByRole("button", { name: "رد" }));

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
    // the REAL app error envelope shape (normalizeApiError): code at error.code
    const conflict = Object.assign(new Error("conflict"), { code: "REFILL_CHANGED" });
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

    // approve is a direct one-click action (reason is optional)
    await userEvent.click(await screen.findByRole("button", { name: "تأیید" }));

    await screen.findByText(/تغییر کرده است؛ فهرست تازه‌سازی شد/);
    expect(refetch).toHaveBeenCalled();
  });

  it("a REFILL_REJECT_REASON_REQUIRED answer gets its own truthful message", async () => {
    const conflict = Object.assign(new Error("bad request"), {
      code: "REFILL_REJECT_REASON_REQUIRED",
    });
    const mutateAsync = jest.fn().mockRejectedValue(conflict);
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

    await userEvent.click(await screen.findByRole("button", { name: "تأیید" }));
    await screen.findByText(/بدون ذکر دلیل مجاز نیست/);
  });

  it("loading / error / empty are each explicit — and none of them fabricates a row", () => {
    // start from an EMPTY queue, then walk loading → error explicitly
    mockQueue({ data: [] });
    const { rerender } = renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });
    rerender(<RefillRequestsPage />);
    expect(screen.getByText(/درخواستی در این وضعیت ثبت نشده است/)).toBeInTheDocument();

    mockQueue({ isPending: true, data: null });
    rerender(<RefillRequestsPage />);
    expect(screen.getByLabelText("در حال دریافت درخواست‌ها")).toBeInTheDocument();
    expect(screen.queryByText(/#r-1/)).not.toBeInTheDocument();

    mockQueue({ isError: true, data: null });
    rerender(<RefillRequestsPage />);
    expect(screen.getByText(/دریافت درخواست‌های تمدید ناموفق بود/)).toBeInTheDocument();
    expect(screen.queryByText(/#r-1/)).not.toBeInTheDocument();
  });
});

describe("RefillRequestsPage — Phase-2 display enrichment (safe identity, medication, reason, double-click)", () => {
  afterEach(() => jest.resetAllMocks());

  const ENRICHED = [
    {
      id: "r-9",
      patient_ref: "abcd1234",
      patient_medication_id: "pm-9",
      medication_name: "متفورمین ۵۰۰",
      status: "PENDING",
      note: null,
      created_at: "2026-09-05T00:00:00Z",
      updated_at: "2026-09-05T00:00:00Z",
    },
    {
      id: "r-10",
      patient_ref: "ffff0000",
      patient_medication_id: "pm-10",
      medication_name: "وارفارین ۵",
      status: "REJECTED",
      note: "[QA-PHR-007] موجودی کافی نیست",
      created_at: "2026-09-04T00:00:00Z",
      updated_at: "2026-09-04T00:00:00Z",
    },
  ];

  it("a queue row shows the opaque patient ref and the resolved medication name (no raw UUIDs, no invented identity)", () => {
    mockQueue({ data: ENRICHED });
    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const pendingCard = screen.getByRole("group", {
      name: /درخواست تمدید #r-9/,
    });
    expect(within(pendingCard).getByText("abcd1234")).toBeInTheDocument();
    expect(within(pendingCard).getByText(/متفورمین ۵۰۰/)).toBeInTheDocument();
    // the raw patient UUID is not in the payload anymore — nothing to leak
    expect(pendingCard.textContent).not.toMatch(/patient_id/);
  });

  it("a REJECTED row shows its persisted reason verbatim (the WHY is visible, §38)", () => {
    mockQueue({ data: ENRICHED });
    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const rejectedCard = screen.getByRole("group", {
      name: /درخواست تمدید #r-10/,
    });
    expect(
      within(rejectedCard).getByText(/دلیل رد: \[QA-PHR-007\] موجودی کافی نیست/),
    ).toBeInTheDocument();
  });

  it("missing display fields fall back to an honest — never a fabricated name", () => {
    mockQueue({
      data: [{ id: "r-11", patient_medication_id: "pm-11", status: "PENDING", created_at: "2026-09-06T00:00:00Z" }],
    });
    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const card = screen.getByRole("group", { name: /درخواست تمدید #r-11/ });
    expect(within(card).getByText("دارو: —")).toBeInTheDocument();
    expect(within(card).getByText(/بیمار: —/)).toBeInTheDocument();
  });

  it("while a lifecycle mutation is in flight, action buttons are disabled (double-click protection, §40)", () => {
    mockQueue({ data: ENRICHED });
    jest.spyOn(hooks, "useRefillLifecycleMutation").mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue({}),
      isPending: true,
    });
    renderWithAuth(<RefillRequestsPage />, { user: aPharmacist() });

    const pendingCard = screen.getByRole("group", {
      name: /درخواست تمدید #r-9/,
    });
    expect(
      within(pendingCard).getByRole("button", { name: "تأیید" }),
    ).toBeDisabled();
    expect(
      within(pendingCard).getByRole("button", { name: "رد" }),
    ).toBeDisabled();
  });
});
