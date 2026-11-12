import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderPublicProfilePage from "./ProviderPublicProfilePage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerRegistrationApi";
jest.mock("../../api/providerRegistrationApi");

const doctor = aPharmacistUser({ role: "doctor", permissions: ["provider.public_profile.manage"] });
const profile = (can_publish = true, published = false) => ({
  published, version: 2, consent_text: "", headline: "", about: "", city: "", languages: [], experience: [],
  can_publish, history: [],
});
beforeEach(() => {
  jest.clearAllMocks();
  api.readPublicProfile.mockResolvedValue(profile());
  api.savePublicProfile.mockResolvedValue({ ...profile(), version: 3, published: true });
});

it("requires explicit consent and current authority before publishing an allowlisted projection", async () => {
  renderWithAuth(<ProviderPublicProfilePage />, { user: doctor, route: "/doctor/public-profile" });
  await screen.findByText(/صلاحیت جاری دارد/);
  const publish = screen.getByRole("button", { name: "انتشار با رضایت صریح" });
  expect(publish).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^عنوان حرفهای/), "پزشک عمومی");
  await userEvent.type(screen.getByLabelText(/^شهر فعالیت/), "تهران");
  await userEvent.type(screen.getByLabelText(/^زبانها/), "فارسی، انگلیسی");
  await userEvent.type(screen.getByLabelText(/^سوابق/), "پزشک عمومی | مرکز مصنوعی | ۱۴۰۰ | خدمات سرپایی");
  await userEvent.click(screen.getByRole("checkbox"));
  expect(publish).toBeEnabled();
  await userEvent.click(publish);
  await waitFor(() => expect(api.savePublicProfile).toHaveBeenCalledWith(expect.objectContaining({
    expected_version: 2,
    published: true,
    headline: "پزشک عمومی",
    city: "تهران",
    languages: ["فارسی", "انگلیسی"],
    experience: [{ title: "پزشک عمومی", organization: "مرکز مصنوعی", period: "۱۴۰۰", description: "خدمات سرپایی" }],
  })));
  const body = api.savePublicProfile.mock.calls[0][0];
  expect(body.consent_text).toMatch(/موافقم/);
  expect(body).not.toHaveProperty("license_number");
  expect(body).not.toHaveProperty("document_ids");
  expect(body).not.toHaveProperty("role");
  expect(await screen.findByText(/نمایه عمومی با رضایت صریح/)).toBeInTheDocument();
});

it("keeps publishing unavailable when current canonical eligibility is absent", async () => {
  api.readPublicProfile.mockResolvedValue(profile(false));
  renderWithAuth(<ProviderPublicProfilePage />, { user: doctor, route: "/doctor/public-profile" });
  await screen.findByText(/صلاحیت جاری کامل نیست/);
  expect(screen.getByRole("button", { name: "انتشار با رضایت صریح" })).toBeDisabled();
  expect(api.savePublicProfile).not.toHaveBeenCalled();
});

it("does not silently replay a CAS conflict", async () => {
  api.savePublicProfile.mockRejectedValue({ status: 409 });
  renderWithAuth(<ProviderPublicProfilePage />, { user: doctor, route: "/doctor/public-profile" });
  await screen.findByText(/صلاحیت جاری دارد/);
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "انتشار با رضایت صریح" }));
  expect(await screen.findByText(/نسخه نمایه یا صلاحیت جاری تغییر کرده/)).toBeInTheDocument();
  expect(api.savePublicProfile).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "انتشار با رضایت صریح" })).toBeDisabled();
});

it("renders the allowlisted live public projection separating verified claims, authorized services, and self-declared fields", async () => {
  api.readPublicProviderView.mockResolvedValue({
    profile_id: doctor.user_id,
    professional_title: "پزشک",
    display_name: "دکتر نمونه",
    identity_and_credential_reviewed: true,
    verified_information: {
      specialties: [{ value: "قلب و عروق" }],
      subspecialties: [],
      practice_centers: [{ value: "مرکز درمانی نمونه" }],
    },
    authorized_services: [{ service_id: "s1", name: "مشاوره تخصصی", method: "text", description: "پیگیری" }],
    self_declared_information: { headline: "پزشک قلب", city: "تهران" },
  });
  renderWithAuth(<ProviderPublicProfilePage />, { user: doctor, route: "/doctor/public-profile" });
  await screen.findByText(/صلاحیت جاری دارد/);
  await userEvent.click(screen.getByRole("button", { name: "پیش‌نمایش کارت عمومی زنده" }));
  await screen.findByText(/دکتر نمونه — پزشک/);
  expect(screen.getByText(/هویت و مدرک بررسی‌شده/)).toBeInTheDocument();
  expect(screen.getByText(/مرکز درمانی نمونه/)).toBeInTheDocument();
  expect(screen.getByText(/مشاوره تخصصی/)).toBeInTheDocument();
});
