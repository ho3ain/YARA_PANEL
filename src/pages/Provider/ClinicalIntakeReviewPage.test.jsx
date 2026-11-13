import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import ClinicalIntakeReviewPage from "./ClinicalIntakeReviewPage";
import * as api from "../../api/intakeGovernanceApi";

jest.mock("../../api/intakeGovernanceApi");

beforeEach(() => {
  jest.clearAllMocks();
  api.listClinicalReviewQueue.mockResolvedValue({
    questions: [
      {
        question_id: "q-rev-1",
        label_fa: "آیا تنگی نفس دارید؟",
        version: 1,
        governance_status: "CLINICAL_REVIEW",
      },
    ],
    questionnaires: [],
    rules: [],
    topics: [],
  });
  api.listApprovedBankQuestions.mockResolvedValue([]);
  api.decideClinicalIntakeReview.mockResolvedValue({ governance_status: "APPROVED" });
  api.proposeClinicalQuestion.mockResolvedValue({ question_id: "q-prop-1" });
});

it("lets a clinical reviewer approve queue items and propose new questions without self-publishing", async () => {
  renderWithAuth(<ClinicalIntakeReviewPage />, {
    user: aPharmacistUser({
      role: "doctor",
      permissions: ["intake.clinical.review", "intake.clinical.approve"],
    }),
  });
  expect(await screen.findByText("آیا تنگی نفس دارید؟")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "تأیید" }));
  await waitFor(() =>
    expect(api.decideClinicalIntakeReview).toHaveBeenCalledWith("QUESTION", "q-rev-1", {
      decision: "APPROVE",
      notes: "Clinically verified",
    }),
  );

  await userEvent.click(screen.getByRole("tab", { name: "پیشنهاد سوال بالینی جدید" }));
  await userEvent.type(screen.getByLabelText(/^کلید سوال/), "doc_fever");
  await userEvent.type(screen.getByLabelText(/^متن فارسی سوال/), "آیا تب دارید؟");
  await userEvent.click(screen.getByRole("button", { name: "ثبت پیشنهاد بالینی" }));
  await waitFor(() =>
    expect(api.proposeClinicalQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ question_key: "doc_fever", label_fa: "آیا تب دارید؟" }),
    ),
  );
});
