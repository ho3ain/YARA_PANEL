import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import IntakeGovernancePage from "./IntakeGovernancePage";
import * as api from "../../api/intakeGovernanceApi";

jest.mock("../../api/intakeGovernanceApi");

const adminPermissions = [
  "intake.topic.manage",
  "intake.question.manage",
  "intake.questionnaire.manage",
  "intake.rule.manage",
  "intake.governance.publish",
  "intake.audit.read",
  "intake.retention.manage",
];

beforeEach(() => {
  jest.clearAllMocks();
  api.getAiBoundaryStatus.mockResolvedValue({ enabled: false, mode: "deterministic_only" });
  api.getIntakeGovernanceOverview.mockResolvedValue({
    counts: {
      pending_review: 1,
      approved_not_published: 1,
      suspended: 0,
      deprecated: 0,
      changes_requested: 0,
      archived: 0,
      published: 2,
    },
    pending_review: [
      {
        entity_type: "QUESTION",
        entity_id: "q-pending",
        entity_key: "allergy_hx",
        version: 1,
        title_fa: "سابقه حساسیت",
        governance_status: "CLINICAL_REVIEW",
      },
    ],
    approved_not_published: [
      {
        entity_type: "RULE",
        entity_id: "r-approved",
        entity_key: "red_flag",
        version: 2,
        title_fa: "قانون پرچم قرمز",
        governance_status: "APPROVED",
      },
    ],
    suspended: [],
    deprecated: [],
    changes_requested: [],
  });
  api.listAdminIntakeCountries.mockResolvedValue([
    {
      country_code: "IR",
      name_fa: "ایران",
      name_en: "Iran",
      service_allowed: true,
      active: true,
      requires_additional_notice: false,
    },
  ]);
  api.listRetentionPolicies.mockResolvedValue([
    {
      policy_id: "rp-1",
      policy_key: "matching_365d",
      data_category: "MATCHING_INTAKE",
      title_fa: "نگهداری ۳۶۵ روزه تطبیق",
      retention_days: 365,
      archive_after_days: 90,
      deletion_mode: "ANONYMIZE",
      active: false,
      created_by: "admin-1",
      approved_by: null,
    },
    {
      policy_id: "rp-2",
      policy_key: "template_clinical_documents",
      data_category: "CLINICAL_DOCUMENTS",
      title_fa: "الگوی نگهداری مدارک بالینی",
      retention_days: 1825,
      archive_after_days: 365,
      deletion_mode: "ARCHIVE_ONLY",
      active: false,
      created_by: null,
      approved_by: null,
    },
  ]);
  api.listRetentionLegalHolds.mockResolvedValue([]);
  api.listRetentionEvents.mockResolvedValue([]);
  api.executeRetentionSweep.mockResolvedValue({
    dry_run: true,
    evaluated_policies_count: 1,
    skipped_unapproved_or_inactive_count: 0,
    outcomes: [{ policy_key: "matching_365d", archived_count: 0, blocked_by_legal_hold_count: 1 }],
  });
  api.listIntakeTopics.mockResolvedValue([
    {
      topic_id: "t-1",
      domain: "pharmacist_services",
      key: "drug_interaction",
      name_fa: "تداخل دارویی",
      version: 1,
      governance_status: "APPROVED",
      requires_clinical_intake: true,
      out_of_scope: false,
    },
  ]);
  api.listIntakeQuestions.mockResolvedValue([
    {
      question_id: "q-1",
      question_key: "sample_symptom",
      label_fa: "شدت علائم",
      question_type: "SINGLE_SELECT",
      version: 1,
      governance_status: "DRAFT",
      options: [],
      validation_rules: {},
    },
  ]);
  api.listIntakeQuestionnaires.mockResolvedValue([]);
  api.listIntakeRules.mockResolvedValue([]);
  api.listIntakeGovernanceEvents.mockResolvedValue([]);
  api.publishIntakeTopic.mockResolvedValue({ topic_id: "t-1", governance_status: "PUBLISHED" });
  api.publishIntakeRule.mockResolvedValue({ rule_id: "r-approved", governance_status: "PUBLISHED" });
  api.previewIntakeRule.mockResolvedValue({
    matched: true,
    referenced_fields: ["sample_symptom"],
    evaluation: { safety_flags: [{ severity: "high" }] },
  });
});

it("blocks unauthorized users without issuing governance requests", () => {
  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: [] }),
  });
  expect(screen.getByText(/مجوز مدیریت حاکمیت شرح‌حال بالینی برای حساب شما فعال نیست/)).toBeInTheDocument();
  expect(api.listIntakeTopics).not.toHaveBeenCalled();
});

it("displays AI disabled boundary status and supports publishing approved topics", async () => {
  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: adminPermissions }),
  });
  expect(await screen.findByText(/غیرفعال \(موتور قطعی قوانین فعال است\)/)).toBeInTheDocument();
  expect(await screen.findByText("تداخل دارویی")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "انتشار" }));
  await waitFor(() => expect(api.publishIntakeTopic).toHaveBeenCalledWith("t-1", {}));
});

it("surfaces server 403 Separation-of-Duties errors truthfully", async () => {
  api.publishIntakeTopic.mockRejectedValue({
    response: { status: 403, data: { message: "SELF_APPROVAL_FORBIDDEN" } },
  });
  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: adminPermissions }),
  });
  await userEvent.click(await screen.findByRole("button", { name: "انتشار" }));
  expect(await screen.findByText(/تفکیک وظایف/)).toBeInTheDocument();
});

it("runs deterministic AST preview in the rules tab", async () => {
  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: adminPermissions }),
  });
  await userEvent.click(await screen.findByRole("tab", { name: /قوانین قطعی و ایمنی/ }));
  await userEvent.click(await screen.findByRole("button", { name: "پیش‌نمایش و اعتبارسنجی AST" }));
  expect(await screen.findByText(/تطابق: بله \| فیلدهای ارجاعی: sample_symptom/)).toBeInTheDocument();
});

it("Phase 2.1 Section 4: supports Question Bank search, Form visual ordering + Patient Preview, Visual Rule Builder, Approval Dashboard & Retention Governance", async () => {
  api.listIntakeQuestions.mockResolvedValue([
    {
      question_id: "q-1",
      question_key: "sample_symptom",
      label_fa: "شدت علائم",
      question_type: "SINGLE_SELECT",
      version: 1,
      governance_status: "PUBLISHED",
      options: [{ key: "severe", label_fa: "شدید" }],
      special_options: { unknown: true, none_of_the_above: true },
      validation_rules: {},
    },
    {
      question_id: "q-2",
      question_key: "allergy_note",
      label_fa: "سابقه حساسیت دارویی",
      question_type: "SHORT_TEXT",
      version: 1,
      governance_status: "PUBLISHED",
      options: [],
      special_options: { unknown: true },
      validation_rules: {},
    },
  ]);

  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: adminPermissions }),
  });

  // 1. Question Bank search
  await userEvent.click(await screen.findByRole("tab", { name: /۲\. بانک سوالات بالینی/ }));
  const searchInput = await screen.findByLabelText("جستجو در بانک سوالات");
  await userEvent.type(searchInput, "allergy");
  await waitFor(() =>
    expect(api.listIntakeQuestions).toHaveBeenCalledWith(
      expect.objectContaining({ search: "allergy" }),
    ),
  );

  // 2. Questionnaire Builder ordering + Patient Preview dialog
  await userEvent.click(screen.getByRole("tab", { name: /۳\. فرم‌ساز پرسشنامه/ }));
  await userEvent.click(await screen.findByRole("button", { name: /\+ شدت علائم/ }));
  await userEvent.click(screen.getByRole("button", { name: /\+ سابقه حساسیت دارویی/ }));
  const moveUpButtons = screen.getAllByRole("button", { name: /↑ بالا/ });
  expect(moveUpButtons[1]).toBeEnabled();
  await userEvent.click(moveUpButtons[1]);
  expect(screen.getByText(/1\. سابقه حساسیت دارویی/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "پیش‌نمایش نمای بیمار" }));
  expect(await screen.findByText(/پیش‌نمایش نمای بیمار:/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "بستن پیش‌نمایش" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

  // 3. Visual Rule Builder + Advanced JSON toggle
  await userEvent.click(screen.getByRole("tab", { name: /۴\. قوانین قطعی و ایمنی/ }));
  expect(await screen.findByText(/سازنده گرافیکی قانون/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "حالت پیشرفته (JSON)" }));
  expect(await screen.findByLabelText(/درخت شرط قطعی AST/)).toBeInTheDocument();

  // 4. Centralized Approval Dashboard
  await userEvent.click(screen.getByRole("tab", { name: /۶\. داشبورد تأیید و وضعیت نسخه‌ها/ }));
  expect(await screen.findByText("قانون پرچم قرمز")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "انتشار فوری" }));
  await waitFor(() => expect(api.publishIntakeRule).toHaveBeenCalledWith("r-approved", {}));

  // 5. Retention Governance panel + Dry-Run
  await userEvent.click(screen.getByRole("tab", { name: /۸\. نگهداری داده و توقف قانونی/ }));
  expect(await screen.findByText("matching_365d")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "شبیه‌سازی (Dry-Run)" }));
  await waitFor(() => expect(api.executeRetentionSweep).toHaveBeenCalledWith({ dry_run: true }));
}, 30000);

it("enforces intake.retention.manage permission on Retention Governance tab", async () => {
  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({
      role: "admin",
      permissions: adminPermissions.filter((p) => p !== "intake.retention.manage"),
    }),
  });
  await userEvent.click(await screen.findByRole("tab", { name: /۸\. نگهداری داده و توقف قانونی/ }));
  expect(await screen.findByText(/intake\.retention\.manage/)).toBeInTheDocument();
  expect(api.listRetentionPolicies).not.toHaveBeenCalled();
});

it("Phase 2.2: supports DATETIME/DURATION/FILE_DOCUMENT_REFERENCE types, Drag & Drop reorder, static rule cycle/conflict block, and seeded retention template customization", async () => {
  api.listIntakeQuestions.mockResolvedValue([
    {
      question_id: "q-1",
      question_key: "q_alpha",
      label_fa: "زمان شروع",
      question_type: "DATETIME",
      version: 1,
      governance_status: "PUBLISHED",
      options: [],
      validation_rules: {},
    },
    {
      question_id: "q-2",
      question_key: "q_beta",
      label_fa: "مدت زمان",
      question_type: "DURATION",
      version: 1,
      governance_status: "PUBLISHED",
      options: [],
      validation_rules: {},
    },
  ]);
  api.listIntakeRules.mockResolvedValue([
    {
      rule_id: "r-existing",
      rule_key: "alpha_shows_beta",
      rule_type: "VISIBILITY",
      governance_status: "PUBLISHED",
      condition_ast: { op: "IS_ANSWERED", field: "q_alpha" },
      effect_payload: { target_question_id: "q-2", visible: true },
    },
  ]);

  renderWithAuth(<IntakeGovernancePage />, {
    user: aPharmacistUser({ role: "admin", permissions: adminPermissions }),
  });

  // 1. New question types in Tab 2
  await userEvent.click(await screen.findByRole("tab", { name: /۲\. بانک سوالات بالینی/ }));
  const qTypeSelect = await screen.findByLabelText("نوع سوال");
  await userEvent.click(qTypeSelect);
  expect(await screen.findByRole("option", { name: "DATETIME" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "DURATION" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "FILE_DOCUMENT_REFERENCE" })).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");

  // 2. HTML5 Drag & Drop reorder in Tab 3
  await userEvent.click(screen.getByRole("tab", { name: /۳\. فرم‌ساز پرسشنامه/ }));
  await userEvent.click(await screen.findByRole("button", { name: /\+ زمان شروع/ }));
  await userEvent.click(screen.getByRole("button", { name: /\+ مدت زمان/ }));
  const firstCard = screen.getByTestId("builder-item-q_alpha");
  const secondCard = screen.getByTestId("builder-item-q_beta");
  const transfer = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k] || ""; }, effectAllowed: "move" };
  fireEvent.dragStart(secondCard, { dataTransfer: transfer });
  fireEvent.dragOver(firstCard, { dataTransfer: transfer });
  fireEvent.drop(firstCard, { dataTransfer: transfer });
  fireEvent.dragEnd(secondCard);
  expect(screen.getByText(/1\. مدت زمان/)).toBeInTheDocument();

  // 3. Static circular dependency detection in Tab 4 blocks saving cyclic rule
  await userEvent.click(screen.getByRole("tab", { name: /۴\. قوانین قطعی و ایمنی/ }));
  await userEvent.click(await screen.findByLabelText("نوع قانون"));
  await userEvent.click(await screen.findByRole("option", { name: "VISIBILITY" }));
  await userEvent.click(await screen.findByRole("button", { name: "حالت پیشرفته (JSON)" }));
  await userEvent.type(screen.getByLabelText(/کلید قانون/), "beta_shows_alpha");
  await userEvent.type(screen.getByLabelText(/نام فارسی قانون/), "قانون چرخه‌ای");
  fireEvent.change(screen.getByLabelText(/درخت شرط قطعی AST/), {
    target: { value: JSON.stringify({ op: "IS_ANSWERED", field: "q_beta" }) },
  });
  fireEvent.change(screen.getByLabelText(/خروجی \/ اقدام قانون/), {
    target: { value: JSON.stringify({ target_question_id: "q-1", visible: true }) },
  });
  expect(await screen.findByTestId("rule-static-error")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "ثبت قانون" }));
  expect(api.createIntakeRule).not.toHaveBeenCalled();

  // 4. Seeded retention template shows customization button (not direct approve)
  await userEvent.click(screen.getByRole("tab", { name: /۸\. نگهداری داده و توقف قانونی/ }));
  expect(await screen.findByText("template_clinical_documents")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "سفارشی‌سازی و ارسال پیش‌نویس" }));
  expect(screen.getByLabelText(/کلید سیاست/)).toHaveValue("template_clinical_documents");
}, 35000);
