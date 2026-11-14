import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import MatchingOperationsPage from "./MatchingOperationsPage";
import { careMatchingApi } from "../../api/safetyMatchingApi";

jest.mock("../../api/safetyMatchingApi", () => ({
  careMatchingApi: {
    listPolicies: jest.fn(),
    updatePolicy: jest.fn(),
    listCareRequests: jest.fn(),
    getCareRequest: jest.fn(),
    getOpsTrace: jest.fn(),
    sweepExpiredOffers: jest.fn(),
    listOutbox: jest.fn(),
    dispatchOutbox: jest.fn(),
  },
}));

const ADMIN_OPS_USER = aPharmacistUser({
  role: "admin",
  permissions: [
    "matching.policy.manage",
    "matching.operations.read",
    "matching.operations.manage",
  ],
});

beforeEach(() => {
  jest.clearAllMocks();
  careMatchingApi.listPolicies.mockResolvedValue([
    {
      policy_id: "mp-doc",
      provider_type: "doctor",
      policy_key: "ir_doctor_matching_v1",
      version: 1,
      country_code: "IR",
      allocation_mode: "SEQUENTIAL",
      config: {
        offer_ttl_minutes: 15,
        patient_confirm_ttl_minutes: 10,
        weights: { clinical: 0.45, operational: 0.35, preference: 0.2 },
      },
    },
    {
      policy_id: "mp-ph",
      provider_type: "pharmacist",
      policy_key: "ir_pharmacist_matching_v1",
      version: 1,
      country_code: "IR",
      allocation_mode: "SEQUENTIAL",
      config: {
        offer_ttl_minutes: 10,
        patient_confirm_ttl_minutes: 10,
        weights: { clinical: 0.4, operational: 0.4, preference: 0.2 },
      },
    },
  ]);
  careMatchingApi.listCareRequests.mockResolvedValue([
    {
      care_request_id: "req-11111111-1111-4111-8111-111111111111",
      request_number: "CR-2026-0001",
      request_mode: "SMART_INSTANT",
      status: "AWAITING_PROVIDER_ACCEPTANCE",
      safety_routing_path: "ROUTINE",
    },
  ]);
  careMatchingApi.getOpsTrace.mockResolvedValue({
    matching_runs: [{ run_id: "run-1" }],
    offers: [{ offer_id: "off-1", sequence_no: 1 }],
    assignments: [],
    candidates: [
      {
        candidate_id: "cand-1",
        provider_type: "pharmacist",
        provider_user_id: "prov-11111111-1111-4111-8111-111111111111",
        eligible: true,
        rank_position: 1,
        disqualification_reasons: [],
        total_score: 0.87,
      },
      {
        candidate_id: "cand-2",
        provider_type: "doctor",
        provider_user_id: "prov-22222222-2222-4222-8222-222222222222",
        stage_reached: "STAGE1_ELIGIBILITY",
        eligible: false,
        rank_position: null,
        disqualification_codes: ["SERVICE_AUTHORIZATION_MISSING"],
        total_score: null,
      },
    ],
  });
  careMatchingApi.listOutbox.mockResolvedValue([]);
  careMatchingApi.sweepExpiredOffers.mockResolvedValue({
    expired_offers: 2,
    expired_confirmations: 1,
  });
  careMatchingApi.updatePolicy.mockResolvedValue({ version: 2 });
});

it("renders separate doctor/pharmacist sequential policies for IR and updates policy", async () => {
  renderWithAuth(<MatchingOperationsPage />, { user: ADMIN_OPS_USER });

  expect(await screen.findByText(/ir_doctor_matching_v1/)).toBeInTheDocument();
  expect(screen.getByText(/ir_pharmacist_matching_v1/)).toBeInTheDocument();
  expect(screen.getAllByText("SEQUENTIAL").length).toBeGreaterThanOrEqual(2);

  fireEvent.click(screen.getByRole("button", { name: "ثبت نسخه سیاست" }));
  await waitFor(() =>
    expect(careMatchingApi.updatePolicy).toHaveBeenCalledWith(
      expect.objectContaining({
        provider_type: "doctor",
        country_code: "IR",
      }),
    ),
  );
});

it("shows 4-stage explainability trace and disqualification reasons on request inspect", async () => {
  renderWithAuth(<MatchingOperationsPage />, { user: ADMIN_OPS_USER });

  fireEvent.click(screen.getByRole("tab", { name: "درخواست‌ها و توضیح‌پذیری ۴ مرحله" }));
  expect(await screen.findByText("CR-2026-0001")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "مشاهده توضیح‌پذیری" }));
  expect(await screen.findByText("SERVICE_AUTHORIZATION_MISSING")).toBeInTheDocument();
  expect(screen.getByText("0.87")).toBeInTheDocument();
});

it("executes expired offer timeout sweep on operations tab", async () => {
  renderWithAuth(<MatchingOperationsPage />, { user: ADMIN_OPS_USER });

  fireEvent.click(screen.getByRole("tab", { name: "زمان‌بندی و Domain Outbox" }));
  const sweepBtn = await screen.findByRole("button", {
    name: /بررسی پیشنهادهای منقضی و تخصیص بعدی/,
  });
  fireEvent.click(sweepBtn);

  await waitFor(() => expect(careMatchingApi.sweepExpiredOffers).toHaveBeenCalled());
  expect(
    await screen.findByText(/3 پیشنهاد یا تأیید منقضی پردازش شد/),
  ).toBeInTheDocument();
});
