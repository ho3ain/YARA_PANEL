import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderOnboardingPage from "./ProviderOnboardingPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerRegistrationApi";
jest.mock("../../api/providerRegistrationApi");

const doctor = aPharmacistUser({ role: "doctor", permissions: [] });
const application = (version = 0, state = "DRAFT") => ({
  application_id: "app-1", provider_type: "doctor", state, version, revision: 0,
  approved_revision: null, eligibility_status: "active",
  draft: { first_name: "", last_name: "", license_number: "", claims: [] },
  reviews: [],
});
beforeEach(() => {
  jest.clearAllMocks();
  api.initializeProviderRegistration.mockResolvedValue(application());
  api.readProviderRegistration.mockResolvedValue(application());
  api.listActiveProviderCatalog.mockResolvedValue({ items: [] });
  let uploadVersion = 0;
  api.uploadProviderDocument.mockImplementation(async () => ({ document: { document_id: `doc-${Math.random()}` }, version: ++uploadVersion }));
  api.saveProviderRegistration.mockResolvedValue(application(3));
  api.submitProviderRegistration.mockResolvedValue(application(4, "SUBMITTED"));
});
const png = (name) => new File([new Uint8Array([1, 2, 3, 4])], name, { type: "image/png" });

it("loads the server CAS draft and saves/uploads/submits immutable evidence without local verification claims", async () => {
  renderWithAuth(<ProviderOnboardingPage />, { user: doctor, route: "/doctor/provider-onboarding" });
  await screen.findByText("وضعیت: DRAFT — ویرایش 0 — نسخه 0");
  await userEvent.type(screen.getByLabelText("نام", { exact: true }), "سنتتیک");
  await userEvent.type(screen.getByLabelText("نام خانوادگی", { exact: true }), "پزشک");
  await userEvent.type(screen.getByLabelText(/^شماره پروانه/), "SYNTHETIC-LICENSE");
  await userEvent.type(screen.getByLabelText(/^اظهار هویت/), "مدرک هویت مصنوعی");
  await userEvent.type(screen.getByLabelText(/^اظهار مدرک حرفهای/), "پروانه مصنوعی");
  await userEvent.type(screen.getByLabelText(/^اظهار شهر یا محل فعالیت/), "شهر مصنوعی");
  fireEvent.change(screen.getByLabelText("بارگذاری مدرک هویت"), { target: { files: [png("identity.png")] } });
  await waitFor(() => expect(api.uploadProviderDocument).toHaveBeenCalledWith("identity", 0, expect.any(File)));
  fireEvent.change(screen.getByLabelText("بارگذاری مدرک مدرک حرفهای"), { target: { files: [png("credential.png")] } });
  await waitFor(() => expect(api.uploadProviderDocument).toHaveBeenCalledWith("credential", 1, expect.any(File)));
  await userEvent.click(await screen.findByRole("button", { name: "ذخیره و ارسال برای بررسی" }));
  await waitFor(() => expect(api.saveProviderRegistration).toHaveBeenCalledWith(2, expect.objectContaining({ first_name: "سنتتیک", license_number: "SYNTHETIC-LICENSE" })));
  expect(api.submitProviderRegistration).toHaveBeenCalledWith(3);
  expect(await screen.findByText(/نسخه شواهد برای بررسی انسانی/)).toBeInTheDocument();
});

it("does not silently replay a stale save and requires an explicit successful server reload", async () => {
  api.saveProviderRegistration.mockRejectedValue({ status: 409 });
  renderWithAuth(<ProviderOnboardingPage />, { user: doctor, route: "/doctor/provider-onboarding" });
  await screen.findByText("وضعیت: DRAFT — ویرایش 0 — نسخه 0");
  await userEvent.type(screen.getByLabelText("نام", { exact: true }), "سنتتیک");
  await userEvent.click(screen.getByRole("button", { name: "ذخیره پیشنویس در سرور" }));
  expect(await screen.findByText(/نسخه پرونده تغییر کرده است/)).toBeInTheDocument();
  expect(api.submitProviderRegistration).not.toHaveBeenCalled();
  api.readProviderRegistration.mockResolvedValue(application(9));
  await userEvent.click(screen.getByRole("button", { name: "دریافت نسخه سرور" }));
  await screen.findByText("وضعیت: DRAFT — ویرایش 0 — نسخه 9");
  expect(screen.queryByText(/نسخه پرونده تغییر کرده است/)).not.toBeInTheDocument();
});

it("allows approved providers to prepare a revised submission without losing active status, supports subspecialty/multi-claims, and shows authorizations", async () => {
  api.readProviderRegistration.mockResolvedValue({
    ...application(6, "APPROVED"),
    revision: 2,
    approved_revision: 2,
    eligible: true,
    eligibility_status: "active",
    claims: [{ claim_id: "c1", dimension: "identity", revision: 2, status: "verified", provenance: "human_reviewed", expires_at: null }],
    authorizations: [{ authorization_id: "a1", service_type_id: "s1", service_name_fa: "ویزیت داروساز", consultation_mode: "text", status: "authorized", requirement_version: 1, valid_from: "2026-01-01T00:00:00Z", expires_at: null }],
  });
  renderWithAuth(<ProviderOnboardingPage />, { user: doctor, route: "/doctor/provider-onboarding" });
  await screen.findByText(/تأییدیه جاری: ویرایش 2 — وضعیت صلاحیت کل: واجد صلاحیت فعال/);
  expect(screen.getByText(/ویزیت داروساز/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^مرجع فعال فوق تخصص/)).toBeInTheDocument();
  expect(screen.getByLabelText("نام", { exact: true })).toBeEnabled();
  await userEvent.click(screen.getByRole("button", { name: "افزودن تحصیلات" }));
  expect(screen.getByLabelText("اظهار تحصیلات (2)")).toBeInTheDocument();
});
