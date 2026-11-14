import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import SafetyGovernancePage from "./SafetyGovernancePage";
import { safetyApi } from "../../api/safetyMatchingApi";

jest.mock("../../api/safetyMatchingApi", () => ({
  safetyApi: {
    getPolicy: jest.fn(),
    listPolicyHistory: jest.fn(),
    updatePolicy: jest.fn(),
    listProtocols: jest.fn(),
    createProtocol: jest.fn(),
    updateProtocol: jest.fn(),
    submitProtocol: jest.fn(),
    claimProtocolReview: jest.fn(),
    decideProtocolReview: jest.fn(),
    publishProtocol: jest.fn(),
    listRules: jest.fn(),
    createRule: jest.fn(),
    updateRule: jest.fn(),
    submitRule: jest.fn(),
    claimRuleReview: jest.fn(),
    decideRuleReview: jest.fn(),
    publishRule: jest.fn(),
    suspendRule: jest.fn(),
    listEscalations: jest.fn(),
    claimEscalation: jest.fn(),
    resolveEscalation: jest.fn(),
    listIncidents: jest.fn(),
    createIncident: jest.fn(),
    reportSafetyComplaint: jest.fn(),
    updateIncident: jest.fn(),
    listFollowups: jest.fn(),
    listGovernanceEvents: jest.fn(),
  },
}));

const FULL_GOVERNANCE_USER = aPharmacistUser({
  role: "super_admin",
  permissions: [
    "safety.governance.read",
    "safety.protocol.manage",
    "safety.rule.manage",
    "safety.clinical.review",
    "safety.clinical.approve",
    "safety.governance.publish",
    "safety.policy.manage",
    "safety.operations.read",
    "safety.operations.manage",
  ],
});

beforeEach(() => {
  jest.clearAllMocks();
  safetyApi.getPolicy.mockResolvedValue({
    policy_id: "pol-1",
    policy_key: "global_safety_policy",
    version: 1,
    ai_execution_mode: "DISABLED_DETERMINISTIC_ONLY",
    config: { active_country_codes: ["IR"] },
  });
  safetyApi.listPolicyHistory.mockResolvedValue([
    {
      policy_id: "pol-1",
      policy_key: "global_safety_policy",
      version: 1,
      ai_execution_mode: "DISABLED_DETERMINISTIC_ONLY",
      config: { active_country_codes: ["IR"] },
    },
  ]);
  safetyApi.listProtocols.mockResolvedValue([
    {
      protocol_id: "proto-1",
      protocol_key: "template_cardiopulmonary_chest_pain",
      version: 1,
      scenario_category: "CARDIOPULMONARY_CHEST_PAIN",
      title_fa: "قالب ارزیابی درد قفسه سینه (غیرفعال)",
      is_template_only: true,
      governance_status: "DRAFT",
    },
  ]);
  safetyApi.listRules.mockResolvedValue([
    {
      rule_id: "rule-1",
      rule_key: "ir_red_flag_sample",
      version: 1,
      safety_layer: "L1_CRITICAL_RED_FLAG",
      routing_impact: "URGENT_CLINICAL_REVIEW",
      title_fa: "هشدار نمونه ارجاع فوری",
      governance_status: "APPROVED",
    },
  ]);
  safetyApi.listEscalations.mockResolvedValue([
    {
      escalation_id: "esc-11111111-1111-4111-8111-111111111111",
      escalation_type: "URGENT_CLINICAL_REVIEW",
      severity: "HIGH",
      status: "OPEN",
      resolution_notes: null,
    },
  ]);
  safetyApi.listIncidents.mockResolvedValue([]);
  safetyApi.listFollowups.mockResolvedValue([
    {
      followup_id: "fu-1",
      followup_type: "POST_CONSULTATION_GUIDANCE",
      status: "ESCALATED_DETERIORATION",
      patient_reported_deterioration: true,
      warning_signs_fa: "تب بالای ۳۹ درجه",
      action_plan_fa: "مراجعه به اورژانس ۱۱۵",
    },
  ]);
  safetyApi.listGovernanceEvents.mockResolvedValue([]);
  safetyApi.publishRule.mockResolvedValue({ governance_status: "PUBLISHED" });
  safetyApi.claimEscalation.mockResolvedValue({ status: "IN_REVIEW" });
  safetyApi.resolveEscalation.mockResolvedValue({ status: "CLEARED_FOR_MATCHING" });
});

it("renders 12-category inactive DRAFT protocol templates and SoD controls", async () => {
  renderWithAuth(<SafetyGovernancePage />, { user: FULL_GOVERNANCE_USER });

  expect(await screen.findByText(/قالب ارزیابی درد قفسه سینه/)).toBeInTheDocument();
  expect(screen.getByText(/فقط قالب \(غیرفعال\)/)).toBeInTheDocument();
  expect(screen.getByText(/پیش‌نویس \(غیرفعال\)/)).toBeInTheDocument();
});

it("supports rules publication, urgent escalation claim, and policy view", async () => {
  renderWithAuth(<SafetyGovernancePage />, { user: FULL_GOVERNANCE_USER });

  await screen.findByText(/قالب ارزیابی درد قفسه سینه/);

  fireEvent.click(screen.getByRole("tab", { name: "قوانین ۷ لایه" }));
  expect(await screen.findByText(/ir_red_flag_sample/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "انتشار رسمی" }));
  await waitFor(() => expect(safetyApi.publishRule).toHaveBeenCalledWith("rule-1"));

  fireEvent.click(screen.getByRole("tab", { name: "صف ارجاع فوری بالینی" }));
  expect(await screen.findByText("URGENT_CLINICAL_REVIEW")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "پذیرش بررسی" }));
  await waitFor(() =>
    expect(safetyApi.claimEscalation).toHaveBeenCalledWith(
      "esc-11111111-1111-4111-8111-111111111111",
    ),
  );

  fireEvent.click(screen.getByRole("tab", { name: "سیاست ایمنی و قلمرو ایران" }));
  expect(await screen.findByText(/سیاست فعال ایمنی: global_safety_policy/)).toBeInTheDocument();
  expect(screen.getAllByText(/DISABLED_DETERMINISTIC_ONLY/).length).toBeGreaterThanOrEqual(2);

  fireEvent.click(screen.getByRole("tab", { name: "پیگیری‌های پس از مشاوره" }));
  expect(await screen.findByText(/تب بالای ۳۹ درجه/)).toBeInTheDocument();
  expect(screen.getByText(/بله \(تشدیدشده\)/)).toBeInTheDocument();
});

it("surfaces backend SoD conflict error truthfully when publish is rejected", async () => {
  safetyApi.publishRule.mockRejectedValue({
    response: {
      status: 409,
      data: { code: "SOD_VIOLATION", message: "منتشرکننده نمی‌تواند تأییدکننده بالینی باشد" },
    },
  });

  renderWithAuth(<SafetyGovernancePage />, { user: FULL_GOVERNANCE_USER });
  fireEvent.click(screen.getByRole("tab", { name: "قوانین ۷ لایه" }));
  await screen.findByText(/ir_red_flag_sample/);
  fireEvent.click(screen.getByRole("button", { name: "انتشار رسمی" }));

  expect(
    await screen.findByText("منتشرکننده نمی‌تواند تأییدکننده بالینی باشد"),
  ).toBeInTheDocument();
});
