import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import CaseClinicalSharingPanel from "./CaseClinicalSharingPanel";
import * as api from "../../api/dataSharingApi";

jest.mock("../../api/dataSharingApi");

beforeEach(() => {
  jest.clearAllMocks();
  api.getCaseIntakeSummary.mockResolvedValue({
    case_id: "case-1",
    case_number: "SC-1001",
    requester_type: "self",
    physical_country_code: "IR",
    answers: [],
  });
  api.getCaseDataSharingState.mockResolvedValue({
    case_id: "case-1",
    requests: [],
    grants: [
      {
        grant_id: "grant-1",
        status: "ACTIVE",
        allowed_data_types: ["MEDICATION_ADHERENCE"],
      },
    ],
  });
  api.createCaseDataAccessRequest.mockResolvedValue({
    request_id: "req-1",
    status: "PENDING",
  });
  api.readCaseSharedClinicalData.mockResolvedValue({
    grant_id: "grant-1",
    expires_at: "2026-11-15T12:00:00Z",
    access_mode: "READ_ONLY",
    data_type: "MEDICATION_ADHERENCE",
    prescribed_or_planned: [{ medication_name: "Metformin", provenance: "prescribed_or_planned" }],
    patient_reported_intake: [
      { status: "TAKEN", provenance: "patient_reported_intake" },
      { status: "SKIPPED", provenance: "patient_reported_intake" },
    ],
    device_generated_data: [{ status: "TAKEN", provenance: "device_generated_data" }],
    adherence_summary: [{ adherence_id: "adh-1", status: "TAKEN" }],
  });
});

it("displays 3-source separated medication adherence provenance from the canonical endpoint", async () => {
  renderWithAuth(<CaseClinicalSharingPanel caseId="case-1" />, {
    user: aPharmacistUser({ role: "pharmacist" }),
  });

  expect(await screen.findByText(/SC-1001/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "مطالعه داده مجوزدار" }));

  expect(
    await screen.findByText(
      /تفکیک سه‌گانه اعتبار داده: تجویزی \/ برنامه‌ریزی‌شده \(1\)، گزارش‌شده توسط بیمار \/ مراقب \(2\)، ثبت‌شده توسط دستگاه \(1\)، شاخص‌های محاسبه‌شده \(1\)/,
    ),
  ).toBeInTheDocument();
});

it("sends canonical createCaseDataAccessRequest payload and handles revoked 403 honestly", async () => {
  api.readCaseSharedClinicalData.mockRejectedValue({
    response: { status: 403, data: { message: "DATA_SHARING_GRANT_REVOKED" } },
  });

  renderWithAuth(<CaseClinicalSharingPanel caseId="case-1" />, {
    user: aPharmacistUser({ role: "pharmacist" }),
  });

  await userEvent.click(screen.getByRole("button", { name: "ارسال درخواست رضایت" }));
  await waitFor(() =>
    expect(api.createCaseDataAccessRequest).toHaveBeenCalledWith(
      "case-1",
      expect.objectContaining({
        requested_data_types: ["MEDICATION_ADHERENCE"],
        purpose_code: "MEDICATION_SAFETY_REVIEW",
        requested_duration_hours: 24,
      }),
    ),
  );

  await userEvent.click(screen.getByRole("button", { name: "مطالعه داده مجوزدار" }));
  expect(await screen.findByText(/کد: 403/)).toBeInTheDocument();
});

it("shows invalidated answer provenance clearly using backend invalidation_reason", async () => {
  api.getCaseIntakeSummary.mockResolvedValue({
    case_id: "case-1",
    case_number: "SC-1001",
    requester_type: "self",
    answers: [
      {
        question_id: "q-2",
        question_key: "allergy_detail",
        answer_status: "INVALIDATED",
        invalidation_reason: "DEPENDENCY_CONDITION_NO_LONGER_MET",
      },
    ],
  });

  renderWithAuth(<CaseClinicalSharingPanel caseId="case-1" />, {
    user: aPharmacistUser({ role: "pharmacist" }),
  });

  expect(
    await screen.findByText(/allergy_detail: نامعتبرشده \(DEPENDENCY_CONDITION_NO_LONGER_MET\)/),
  ).toBeInTheDocument();
});

it("Phase 2.2: sends time_range_from/to on request and enforces clean-scan attachment download", async () => {
  api.readCaseSharedClinicalData.mockResolvedValue({
    grant_id: "grant-att",
    access_mode: "READ_ONLY",
    data_type: "ATTACHMENTS",
    attachments: [
      {
        attachment_id: "att-1",
        detected_mime_type: "application/pdf",
        document_type: "lab_report",
        scan_state: "pending_scan",
      },
    ],
  });
  api.downloadCaseSharedAttachment.mockRejectedValue({
    response: { status: 403, data: { message: "ATTACHMENT_NOT_CLEAN" } },
  });

  renderWithAuth(<CaseClinicalSharingPanel caseId="case-1" />, {
    user: aPharmacistUser({ role: "pharmacist" }),
  });

  fireEvent.change(screen.getByLabelText("از تاریخ داده (اختیاری)"), {
    target: { value: "2026-11-01" },
  });
  await userEvent.click(screen.getByRole("button", { name: "ارسال درخواست رضایت" }));
  await waitFor(() =>
    expect(api.createCaseDataAccessRequest).toHaveBeenCalledWith(
      "case-1",
      expect.objectContaining({
        time_range_from: new Date("2026-11-01").toISOString(),
      }),
    ),
  );

  await userEvent.selectOptions(screen.getByLabelText("نوع داده برای مطالعه"), "ATTACHMENTS");
  await userEvent.click(screen.getByRole("button", { name: "مطالعه داده مجوزدار" }));
  expect(await screen.findByText(/وضعیت اسکن: pending_scan/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "دریافت فایل امن" }));
  expect(await screen.findByText(/اسکن امنیتی موفق \(clean\) ندارد/)).toBeInTheDocument();
});
