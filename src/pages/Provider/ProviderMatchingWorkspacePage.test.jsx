import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import ProviderMatchingWorkspacePage from "./ProviderMatchingWorkspacePage";
import { careMatchingApi, safetyApi } from "../../api/safetyMatchingApi";

jest.mock("../../api/safetyMatchingApi", () => ({
  careMatchingApi: {
    getProviderEligibility: jest.fn(),
    getProviderProfile: jest.fn(),
    upsertProviderProfile: jest.fn(),
    replaceProviderWindows: jest.fn(),
    createProviderSlots: jest.fn(),
    deleteProviderSlot: jest.fn(),
    listProviderOffers: jest.fn(),
    respondProviderOffer: jest.fn(),
    listProviderAssignments: jest.fn(),
    startCareSession: jest.fn(),
  },
  safetyApi: {
    createFollowup: jest.fn(),
  },
}));

const PHARMACIST_PROVIDER = aPharmacistUser({
  role: "pharmacist",
  permissions: ["provider.matching.work"],
});

beforeEach(() => {
  jest.clearAllMocks();
  careMatchingApi.getProviderEligibility.mockResolvedValue({
    eligible: true,
    reasons: [],
  });
  careMatchingApi.getProviderProfile.mockResolvedValue({
    profile: {
      accepting_requests: true,
      advisory_max_active_cases: 5,
    },
    slots: [
      {
        slot_id: "slot-1",
        starts_at: "2026-11-14T10:00:00Z",
        status: "OPEN",
      },
    ],
  });
  careMatchingApi.listProviderOffers.mockResolvedValue([
    {
      offer_id: "offer-11111111-1111-4111-8111-111111111111",
      sequence_no: 1,
      status: "OFFERED",
      expires_at: "2026-11-14T10:15:00Z",
    },
  ]);
  careMatchingApi.listProviderAssignments.mockResolvedValue([
    {
      assignment_id: "assign-11111111-1111-4111-8111-111111111111",
      status: "ASSIGNED",
      service_case_id: null,
    },
  ]);
  careMatchingApi.upsertProviderProfile.mockResolvedValue({ ok: true });
  careMatchingApi.respondProviderOffer.mockResolvedValue({
    offer_status: "PROVIDER_ACCEPTED",
  });
  careMatchingApi.startCareSession.mockResolvedValue({
    service_case: { case_id: "case-1", case_number: "CASE-P3-001" },
  });
});

it("renders live eligibility, availability, sequential offer accept, and CareSession start", async () => {
  renderWithAuth(<ProviderMatchingWorkspacePage />, { user: PHARMACIST_PROVIDER });

  expect(await screen.findByText("واجد شرایط دریافت پیشنهاد")).toBeInTheDocument();
  expect(screen.getByText("#1")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "پذیرش پیشنهاد" }));
  await waitFor(() =>
    expect(careMatchingApi.respondProviderOffer).toHaveBeenCalledWith(
      "offer-11111111-1111-4111-8111-111111111111",
      { decision: "ACCEPT" },
    ),
  );

  fireEvent.click(
    screen.getByRole("button", { name: "شروع جلسه مراقبت (CareSession)" }),
  );
  expect(
    await screen.findByText(/جلسه مراقبت با شماره پرونده CASE-P3-001 ایجاد شد/),
  ).toBeInTheDocument();
});

it("displays catalog gate conflict when doctor attempts CareSession without product approval", async () => {
  careMatchingApi.startCareSession.mockRejectedValue({
    response: {
      status: 409,
      data: {
        code: "CATALOG_APPROVAL_REQUIRED_FOR_CARE_SESSION",
        message: "Service catalog requires product approval before starting CareSession",
      },
    },
  });

  renderWithAuth(<ProviderMatchingWorkspacePage />, { user: PHARMACIST_PROVIDER });

  const startBtn = await screen.findByRole("button", {
    name: "شروع جلسه مراقبت (CareSession)",
  });
  fireEvent.click(startBtn);

  expect(
    await screen.findByText(
      /Service catalog requires product approval before starting CareSession/,
    ),
  ).toBeInTheDocument();
});

it("allows provider to record post-consultation safety followup when CareSession has started", async () => {
  careMatchingApi.listProviderAssignments.mockResolvedValue([
    {
      assignment_id: "assign-started-1",
      status: "SESSION_STARTED",
      service_case_id: "case-started-1",
    },
  ]);
  safetyApi.createFollowup.mockResolvedValue({ followup_id: "fu-99" });

  renderWithAuth(<ProviderMatchingWorkspacePage />, { user: PHARMACIST_PROVIDER });

  const input = await screen.findByPlaceholderText(
    "علائم هشدار پیگیری پس از مشاوره",
  );
  fireEvent.change(input, { target: { value: "تنگی نفس یا تب بالا" } });
  fireEvent.click(screen.getByRole("button", { name: "ثبت پیگیری ایمنی" }));

  await waitFor(() =>
    expect(safetyApi.createFollowup).toHaveBeenCalledWith("case-started-1", {
      followup_type: "POST_CONSULTATION_GUIDANCE",
      warning_signs_fa: "تنگی نفس یا تب بالا",
      action_plan_fa: "در صورت بروز علائم هشدار فوراً با ۱۱۵ تماس بگیرید.",
    }),
  );
});
