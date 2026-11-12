import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import ProviderCatalogPage from "./ProviderCatalogPage";
import * as api from "../../api/providerCatalogApi";
jest.mock("../../api/providerCatalogApi");
const id = "4f07d290-e44d-4b24-a9d3-d2628b29b38e";
const entry = { entry_id: id, kind: "specialty", key: "synthetic", provider_type: "doctor", label_fa: "مدخل مصنوعی", label_en: "TEST", source_reference: "SYNTHETIC TEST ONLY", parent_id: null, evidence_required: true, status: "draft", version: 3 };
const user = (permissions = ["provider.catalog.manage"]) => aPharmacistUser({ role: "admin", permissions });
beforeEach(() => {
  api.listProviderCatalog.mockResolvedValue({ items: [entry], total: 1 });
  api.readProviderCatalog.mockResolvedValue({ entry, history: [{ revision_id: "revision", version: 3, snapshot: entry, changed_by: "test-admin", reason: "دلیل نسخه قبل" }] });
  api.updateProviderCatalog.mockResolvedValue({ ...entry, version: 4 });
});
it("uses server CAS and a required reason; activation is explicit, never automatic", async () => {
  renderWithAuth(<ProviderCatalogPage />, { user: user() });
  await userEvent.click(await screen.findByRole("button", { name: "ویرایش مدخل مصنوعی" }));
  await screen.findByText("ویرایش نسخه 3");
  expect(screen.getByText("دلیل نسخه قبل")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "ذخیره نسخه مستند" })).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^دلیل تغییر/), "تصحیح مرجع مصنوعی");
  await userEvent.click(screen.getByLabelText(/^وضعیت مرجع/));
  expect(screen.getByRole("option", { name: "فعال با مرجع مستند" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("option", { name: "غیرفعال" }));
  await userEvent.click(screen.getByRole("button", { name: "ذخیره نسخه مستند" }));
  await waitFor(() => expect(api.updateProviderCatalog).toHaveBeenCalledWith(id, expect.objectContaining({ expected_version: 3, status: "inactive", reason: "تصحیح مرجع مصنوعی" })));
  await waitFor(() => expect(screen.getByRole("button", { name: "مدخل جدید" })).toBeEnabled());
});
it("locks an uncertain conflict until server reload and never replays automatically", async () => {
  api.updateProviderCatalog.mockRejectedValue({ status: 409 });
  renderWithAuth(<ProviderCatalogPage />, { user: user() });
  await userEvent.click(await screen.findByRole("button", { name: "ویرایش مدخل مصنوعی" }));
  await screen.findByText("ویرایش نسخه 3");
  await userEvent.type(screen.getByLabelText(/^دلیل تغییر/), "تصحیح مورد آزمایشی");
  await userEvent.click(screen.getByRole("button", { name: "ذخیره نسخه مستند" }));
  await screen.findByText(/نسخه یا کلید تغییر کرده است/);
  expect(screen.getByRole("button", { name: "ذخیره نسخه مستند" })).toBeDisabled();
  expect(api.updateProviderCatalog).toHaveBeenCalledTimes(1);
});
it("does not request reference data without the separate catalog permission", () => {
  renderWithAuth(<ProviderCatalogPage />, { user: user([]) });
  expect(screen.getByText("مجوز فعلی مدیریت کاتالوگ را ندارید.")).toBeInTheDocument();
  expect(api.listProviderCatalog).not.toHaveBeenCalled();
});
it("renders denied fetches as errors rather than an empty catalog", async () => {
  api.listProviderCatalog.mockRejectedValue({ status: 403 });
  renderWithAuth(<ProviderCatalogPage />, { user: user() });
  await screen.findByText("مجوز فعلی مدیریت کاتالوگ را ندارید.");
  expect(screen.queryByText("مدخلی ثبت نشده است.")).not.toBeInTheDocument();
});

it("supports practice_center kind and subspecialty parent selection", async () => {
  api.createProviderCatalog = jest.fn().mockResolvedValue({ ...entry, kind: "practice_center", version: 1 });
  renderWithAuth(<ProviderCatalogPage />, { user: user() });
  await userEvent.click(await screen.findByLabelText(/^نوع مدخل/));
  expect(screen.getByRole("option", { name: "مرکز فعالیت معتبر" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("option", { name: "فوق تخصص" }));
  expect(await screen.findByLabelText(/^شناسه تخصص والد/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^انتخاب سریع تخصص والد/)).toBeInTheDocument();
});
