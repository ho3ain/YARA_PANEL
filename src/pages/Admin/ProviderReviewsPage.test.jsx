import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderReviewsPage from "./ProviderReviewsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerReviewApi";
jest.mock("../../api/providerReviewApi");

const id = "b1671281-4787-4626-b97d-6e4f2f9ca234";
const application = { application_id: id, provider_type: "doctor", state: "SUBMITTED", version: 4, revision: 1 };
const admin = (permissions = ["provider.review.read", "provider.review.work", "provider.document.read"]) => aPharmacistUser({ role: "admin", permissions });
beforeEach(() => {
  jest.clearAllMocks();
  api.getProviderReviewQueue.mockResolvedValue({ items: [application], total: 1, page: 1, limit: 50 });
  api.getProviderReview.mockResolvedValue({ application, submitted: { first_name: "متقاضی", last_name: "مصنوعی", license_number: "SYNTHETIC" }, claims: [{ claim_id: "claim", dimension: "identity", status: "submitted", provenance: "self_declared", document_ids: ["doc"] }], reviews: [] });
  api.getProviderPolicies.mockResolvedValue({ decisions: {}, records: [] });
  api.decideProviderReview.mockResolvedValue({ state: "UNDER_REVIEW", version: 5 });
});
async function select() { await userEvent.click(await screen.findByRole("button", { name: `مشاهده پرونده ${id}` })); await screen.findByText("متقاضی مصنوعی"); }

it("renders submitted evidence as unverified and requires reason/source/CAS without activating final approval", async () => {
  renderWithAuth(<ProviderReviewsPage />, { user: admin() });
  await select();
  expect(screen.getByText(/اظهار متقاضی؛ تأییدنشده/)).toBeInTheDocument();
  const submit = screen.getByRole("button", { name: "ثبت تصمیم مستند" });
  expect(submit).toBeDisabled();
  await userEvent.click(screen.getByLabelText(/^تصمیم/));
  expect(screen.queryByRole("option", { name: "تأییدشده" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("option", { name: "در حال بررسی" }));
  await userEvent.type(screen.getByLabelText(/^دلیل تصمیم/), "بررسی مصنوعی");
  expect(submit).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^مرجع شواهد بررسی/), "مدرک مصنوعی");
  await userEvent.click(submit);
  await waitFor(() => expect(api.decideProviderReview).toHaveBeenCalledWith(id, { expected_version: 4, state: "UNDER_REVIEW", reason: "بررسی مصنوعی", evidence_source: "مدرک مصنوعی" }));
  expect(await screen.findByText("تصمیم ثبت شد.")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText(/^تصمیم/)).not.toBeDisabled());
});

it("read-only reviewers cannot decide or fetch private documents without the distinct permission", async () => {
  renderWithAuth(<ProviderReviewsPage />, { user: admin(["provider.review.read"]) });
  await select();
  expect(screen.queryByRole("button", { name: "ثبت تصمیم مستند" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "مشاهده مدرک هویت" })).toBeDisabled();
  expect(api.getPrivateProviderDocument).not.toHaveBeenCalled();
});

it("surfaces stale-version conflicts rather than silently replaying a review", async () => {
  api.decideProviderReview.mockRejectedValue({ status: 409 });
  renderWithAuth(<ProviderReviewsPage />, { user: admin() });
  await select();
  await userEvent.click(screen.getByLabelText(/^تصمیم/));
  await userEvent.click(screen.getByRole("option", { name: "نیازمند اصلاح" }));
  await userEvent.type(screen.getByLabelText(/^دلیل تصمیم/), "مدرک ناقص");
  await userEvent.type(screen.getByLabelText(/^مرجع شواهد بررسی/), "آزمون مصنوعی");
  await userEvent.click(screen.getByRole("button", { name: "ثبت تصمیم مستند" }));
  expect(await screen.findByText(/نسخه پرونده تغییر کرده است/)).toBeInTheDocument();
  expect(api.decideProviderReview).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText(/^دلیل تصمیم/)).toHaveValue("مدرک ناقص");
});

it("shows permission failures as errors, not an empty queue", async () => {
  api.getProviderReviewQueue.mockRejectedValue({ status: 403 });
  renderWithAuth(<ProviderReviewsPage />, { user: admin() });
  expect(await screen.findByText(/مجوز این عملیات در حال حاضر وجود ندارد/)).toBeInTheDocument();
  expect(screen.queryByText("پرونده‌ای ثبت نشده است.")).not.toBeInTheDocument();
});

it("final approval sends explicit independent claim decisions and source validity, never a client authority flag", async () => {
  const current = { ...application, state: "UNDER_REVIEW" };
  api.getProviderReview.mockResolvedValue({ application: current, submitted: { first_name: "متقاضی", last_name: "مصنوعی", license_number: "SYNTHETIC" }, claims: [
    { claim_id: "identity-1", dimension: "identity", status: "submitted", version: 0, revision: 1, provenance: "self_declared", document_ids: [] },
    { claim_id: "credential-1", dimension: "credential", status: "submitted", version: 0, revision: 1, provenance: "self_declared", document_ids: [] }
  ], reviews: [] });
  renderWithAuth(<ProviderReviewsPage />, { user: admin(["provider.review.read", "provider.review.work", "provider.review.approve"]) });
  await select(); await userEvent.click(screen.getByLabelText(/^تصمیم/)); await userEvent.click(screen.getByRole("option", { name: "تأییدشده" }));
  const button = screen.getByRole("button", { name: "ثبت تصمیم مستند" });
  expect(button).toBeDisabled();
  for (const dim of ["هویت", "مجوز حرفه‌ای"]) {
    await userEvent.click(screen.getByLabelText(new RegExp("^نتیجه " + dim))); await userEvent.click(screen.getByRole("option", { name: "تأیید مستند" }));
    await userEvent.type(screen.getByLabelText(new RegExp("^شروع اعتبار " + dim)), "2026-01-01T00:00:00Z");
    await userEvent.type(screen.getByLabelText(new RegExp("^پایان اعتبار " + dim)), "2027-01-01T00:00:00Z");
  }
  await userEvent.type(screen.getByLabelText(/^دلیل تصمیم/), "تأیید مستند مصنوعی"); await userEvent.type(screen.getByLabelText(/^مرجع شواهد بررسی/), "مرجع مصنوعی آزمون"); await userEvent.click(button);
  await waitFor(() => expect(api.decideProviderReview).toHaveBeenCalledWith(id, expect.objectContaining({ expected_version: 4, state: "APPROVED", claim_decisions: [
    { claim_id: "identity-1", expected_version: 0, status: "verified", valid_from: "2026-01-01T00:00:00Z", expires_at: "2027-01-01T00:00:00Z" },
    { claim_id: "credential-1", expected_version: 0, status: "verified", valid_from: "2026-01-01T00:00:00Z", expires_at: "2027-01-01T00:00:00Z" }
  ] })));
  await screen.findByText("تصمیم ثبت شد.");
  await waitFor(() => expect(screen.getByLabelText(/^تصمیم/)).not.toBeDisabled());
}, 15000);

it("authorized admin manages existing claim validity with reason/source and claim CAS", async () => {
  api.getProviderReview.mockResolvedValue({ application: { ...application, state: "APPROVED", approved_revision: 1 }, submitted: { first_name: "متقاضی", last_name: "مصنوعی" }, claims: [{ claim_id: "credential-1", dimension: "credential", status: "verified", version: 2, revision: 1, provenance: "human_reviewed", valid_from: "2026-01-01T00:00:00Z", expires_at: "2027-01-01T00:00:00Z", document_ids: [] }], reviews: [] });
  api.setProviderClaimValidity.mockResolvedValue({ version: 3, status: "revoked" });
  renderWithAuth(<ProviderReviewsPage />, { user: admin(["provider.review.read", "provider.review.approve"]) }); await select();
  await userEvent.click(screen.getByRole("button", { name: "مدیریت اعتبار مجوز حرفه‌ای" }));
  await userEvent.click(screen.getByLabelText(/^وضعیت اعتبار/)); await userEvent.click(screen.getByRole("option", { name: "ابطال" }));
  expect(screen.getByRole("button", { name: "ثبت تغییر اعتبار" })).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^دلیل تغییر اعتبار/), "ابطال مصنوعی مستند"); await userEvent.type(screen.getByLabelText(/^مرجع تغییر اعتبار/), "مرجع مصنوعی آزمون"); await userEvent.click(screen.getByRole("button", { name: "ثبت تغییر اعتبار" }));
  await waitFor(() => expect(api.setProviderClaimValidity).toHaveBeenCalledWith("credential-1", expect.objectContaining({ expected_version: 2, status: "revoked", reason: "ابطال مصنوعی مستند" })));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(screen.getByRole("button", { name: "تازه‌سازی پرونده" })).toBeEnabled());
});

it("displays decrypted claim text, catalog label, queue filters, and REJECTED reopen transition", async () => {
  api.getProviderReview.mockResolvedValue({
    application: { ...application, state: "REJECTED", eligible: false, eligibility_status: "active" },
    submitted: { first_name: "متقاضی", last_name: "مصنوعی", license_number: "SYNTHETIC" },
    claims: [{ claim_id: "c1", dimension: "specialty", submitted_value: "قلب و عروق", catalog_label_fa: "تخصص قلب", catalog_status: "active", status: "submitted", provenance: "self_declared", document_ids: [] }],
    reviews: [],
  });
  renderWithAuth(<ProviderReviewsPage />, { user: admin() });
  await select();
  expect(await screen.findByText(/مقدار ثبت‌شده: قلب و عروق/)).toBeInTheDocument();
  expect(screen.getByText(/مدخل کاتالوگ: تخصص قلب/)).toBeInTheDocument();
  await userEvent.click(screen.getByLabelText(/^تصمیم/));
  expect(screen.getByRole("option", { name: "در حال بررسی" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("option", { name: "در حال بررسی" }));
  await userEvent.click(screen.getByLabelText(/^فیلتر نوع/));
  await userEvent.click(screen.getByRole("option", { name: "داروساز" }));
  await waitFor(() => expect(api.getProviderReviewQueue).toHaveBeenCalledWith(1, { provider_type: "pharmacist" }));
});
