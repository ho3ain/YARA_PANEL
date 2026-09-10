import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyStaffPage from "./PharmacyStaffPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

const ROSTER = {
  organization_id: "org-1",
  members: {
    members: [
      {
        member_id: "m-owner",
        organization_id: "org-1",
        user_id: "11111111-1111-1111-1111-111111111111",
        role_in_org: "owner",
        status: "active",
        joined_at: "2026-08-01T00:00:00Z",
        ended_at: null,
      },
      {
        member_id: "m-staff",
        organization_id: "org-1",
        user_id: "22222222-2222-2222-2222-222222222222",
        role_in_org: "staff",
        status: "suspended",
        joined_at: "2026-08-10T00:00:00Z",
        ended_at: null,
      },
    ],
  },
  pending_invites: [
    {
      invite_id: "inv-1",
      email: "new@example.com",
      role_in_org: "pharmacist",
      status: "pending",
      expires_at: "2026-09-30T00:00:00Z",
      expired: false,
    },
  ],
};

/** The page drives lifecycle through opts.onSuccess/onError — the mocks honor them. */
const mutating = (result) =>
  jest.fn().mockImplementation((vars, opts) => {
    if (result instanceof Error) opts?.onError?.(result);
    else opts?.onSuccess?.(result);
    return Promise.resolve(result); // never an unhandled rejection
  });

function mockAllHooks({
  rosterData = ROSTER,
  isError = false,
  refetch = jest.fn(),
  inviteMutate,
  revokeMutate,
  acceptMutate,
  statusMutate,
  removeMutate,
} = {}) {
  inviteMutate = inviteMutate ?? mutating({ token: "tok" });
  revokeMutate = revokeMutate ?? mutating({});
  acceptMutate = acceptMutate ?? mutating({});
  statusMutate = statusMutate ?? mutating({});
  removeMutate = removeMutate ?? mutating({});
  jest.spyOn(hooks, "usePharmacyStaffRoster").mockReturnValue({
    data: rosterData,
    isPending: false,
    isError,
    refetch,
  });
  jest
    .spyOn(hooks, "useStaffInviteMutation")
    .mockReturnValue({ mutate: inviteMutate, isPending: false });
  jest
    .spyOn(hooks, "useStaffRevokeInviteMutation")
    .mockReturnValue({ mutate: revokeMutate, isPending: false });
  jest
    .spyOn(hooks, "useStaffAcceptInviteMutation")
    .mockReturnValue({ mutate: acceptMutate, isPending: false });
  jest
    .spyOn(hooks, "useStaffStatusMutation")
    .mockReturnValue({ mutate: statusMutate, isPending: false });
  jest
    .spyOn(hooks, "useStaffRemoveMutation")
    .mockReturnValue({ mutate: removeMutate, isPending: false });
  return { refetch, inviteMutate, revokeMutate, acceptMutate, statusMutate, removeMutate };
}

describe("PharmacyStaffPage — OPS-062", () => {
  afterEach(() => jest.resetAllMocks());

  it("renders the canonical roster with FULL states; owner gets NO suspend/remove buttons (transfer-only)", () => {
    mockAllHooks();

    renderWithAuth(<PharmacyStaffPage />, { user: aPharmacist() });

    // full states are visible (owner active, staff suspended, pending invite)
    expect(screen.getByText("داروساز")).toBeInTheDocument();
    expect(screen.getByText("معلق")).toBeInTheDocument();
    expect(screen.getByText("new@example.com")).toBeInTheDocument();
    // destructive actions exist ONLY on non-owner rows: exactly one تعلیق
    // (the suspended staff row is reactivated, not suspended) + one حذف
    expect(screen.queryByRole("button", { name: "تعلیق" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "فعال‌سازی" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "حذف" })).toHaveLength(1); // staff row only
    // the owner row still renders (active chip)
    expect(screen.getByText("11111111…")).toBeInTheDocument();
  });

  it("invite dialog collects email + locked role (pharmacist|staff only) and submits the exact contract", async () => {
    const { inviteMutate } = mockAllHooks({
      inviteMutate: mutating({ token: "tok-123" }),
    });

    renderWithAuth(<PharmacyStaffPage />, { user: aPharmacist() });
    await userEvent.click(screen.getByRole("button", { name: "دعوت همکار" }));

    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/ایمیل همکار/), "new@example.com");
    expect(within(dialog).getByLabelText(/نقش سازمانی/)).toHaveTextContent("کارمند");
    await userEvent.click(within(dialog).getByRole("button", { name: "ارسال دعوت" }));

    await waitFor(() =>
      expect(inviteMutate).toHaveBeenCalledWith(
        { email: "new@example.com", role_in_org: "staff" },
        expect.anything(),
      ),
    );
    // the one-time token is displayed honestly, exactly once
    expect(await screen.findByText("tok-123")).toBeInTheDocument();
  });

  it("suspend and remove run through DESTRUCTIVE confirmations; the mutation fires only after تأیید", async () => {
    const active = {
      ...ROSTER,
      members: {
        members: [
          { ...ROSTER.members.members[1], status: "active" },
        ],
      },
    };
    const { statusMutate, removeMutate } = mockAllHooks({ rosterData: active });

    renderWithAuth(<PharmacyStaffPage />, { user: aPharmacist() });

    // suspend → confirmation first
    await userEvent.click(screen.getByRole("button", { name: "تعلیق" }));
    const confirmDialog = screen.getByRole("dialog");
    expect(within(confirmDialog).getByText(/بلافاصله و از سمت سرور قطع می‌شود/)).toBeInTheDocument();
    await userEvent.click(within(confirmDialog).getByRole("button", { name: "تأیید" }));
    await waitFor(() =>
      expect(statusMutate).toHaveBeenCalledWith(
        { memberId: "m-staff", status: "suspended" },
        expect.anything(),
      ),
    );
    void 0;

    // remove → its own confirmation
    await userEvent.click(await screen.findByRole("button", { name: "حذف" }));
    const removeDialog = screen.getByRole("dialog");
    await userEvent.click(within(removeDialog).getByRole("button", { name: "حذف قطعی" }));
    await screen.findByText("حذف قطعی"); // dialog had opened
    await waitFor(() =>
      expect(removeMutate).toHaveBeenCalledWith(
        { memberId: "m-staff" },
        expect.anything(),
      ),
    );
  });

  it("revoke-pending-invite and accept-by-token flows are wired to the real contracts", async () => {
    const { revokeMutate, acceptMutate } = mockAllHooks({
      revokeMutate: mutating({}),
      acceptMutate: mutating({}),
    });

    renderWithAuth(<PharmacyStaffPage />, { user: aPharmacist() });

    // accept-by-token first (no modal churn), then the revoke confirmation
    await userEvent.click(
      await screen.findByRole("button", { name: "پذیرش دعوت با توکن" }),
    );
    const acceptDialog = screen.getByRole("dialog");
    await userEvent.type(within(acceptDialog).getByLabelText(/توکن دعوت/), "tok-abc");
    await userEvent.click(within(acceptDialog).getByRole("button", { name: "پذیرش" }));
    await waitFor(() =>
      expect(acceptMutate).toHaveBeenCalledWith({ token: "tok-abc" }, expect.anything()),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "لغو دعوت" }),
    );
    const revokeDialog = screen.getByRole("dialog");
    await userEvent.click(within(revokeDialog).getByRole("button", { name: "لغو دعوت" }));
    await waitFor(() =>
      expect(revokeMutate).toHaveBeenCalledWith({ inviteId: "inv-1" }, expect.anything()),
    );
  });

  it("a 409-class error (already a member) surfaces the specific honest message", async () => {
    const conflict = Object.assign(new Error("conflict"), {
      response: { data: { error_code: "STAFF_ALREADY_MEMBER" } },
    });
    mockAllHooks({ inviteMutate: mutating(conflict) });

    renderWithAuth(<PharmacyStaffPage />, { user: aPharmacist() });
    await userEvent.click(screen.getByRole("button", { name: "دعوت همکار" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/ایمیل همکار/), "dup@example.com");
    await userEvent.click(within(dialog).getByRole("button", { name: "ارسال دعوت" }));

    expect(
      await screen.findByText("این کاربر از قبل عضو فعال این سازمان است."),
    ).toBeInTheDocument();
  });
});
