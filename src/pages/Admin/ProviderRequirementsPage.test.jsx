import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderRequirementsPage from "./ProviderRequirementsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerServicesApi";
jest.mock("../../api/providerServicesApi");
const id = "req-1";
const entry = { requirement_id: id, service_type_id: "service-1", provider_type: "pharmacist", description: "الزام مصنوعی", required_entry_ids: [], consultation_mode: "synthetic-only", duration_minutes: null, prerequisites: [], intake_schema_id: null, safety_reference: "TEST ONLY", source_reference: "SYNTHETIC ONLY", status: "draft", version: 3 };
const admin = aPharmacistUser({ role: "admin", permissions: ["provider.catalog.manage"] });
beforeEach(() => { jest.clearAllMocks(); api.listProviderRequirements.mockResolvedValue({ items: [entry] }); api.readProviderRequirement.mockResolvedValue({ entry, history: [] }); api.saveProviderRequirement.mockResolvedValue({ ...entry, version: 4 }); });
it("edits an existing sourced requirement using server CAS, without inventing duration or form", async () => {
  renderWithAuth(<ProviderRequirementsPage />, { user: admin }); await userEvent.click(await screen.findByRole("button", { name: /الزام مصنوعی/ })); await screen.findByDisplayValue("SYNTHETIC ONLY");
  expect(screen.getByRole("button", { name: "ذخیره الزامات مستند" })).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^دلیل تغییر الزامات/), "تصحیح مصنوعی مستند"); await userEvent.click(screen.getByRole("button", { name: "ذخیره الزامات مستند" }));
  await waitFor(() => expect(api.saveProviderRequirement).toHaveBeenCalledWith(id, expect.objectContaining({ expected_version: 3, service_type_id: "service-1", status: "draft", required_entry_ids: [], prerequisites: [], reason: "تصحیح مصنوعی مستند" })));
  const data = api.saveProviderRequirement.mock.calls[0][1]; expect(data).not.toHaveProperty("duration_minutes"); expect(data).not.toHaveProperty("intake_schema_id"); await screen.findByText("نسخه الزامات خدمت ذخیره شد.");
  await waitFor(() => expect(screen.getByRole("button", { name: "الزام جدید" })).toBeEnabled());
});
it("does not replay stale requirement mutations until server reload", async () => {
  api.saveProviderRequirement.mockRejectedValue({ status: 409 }); renderWithAuth(<ProviderRequirementsPage />, { user: admin }); await userEvent.click(await screen.findByRole("button", { name: /الزام مصنوعی/ })); await screen.findByDisplayValue("SYNTHETIC ONLY"); await userEvent.type(screen.getByLabelText(/^دلیل تغییر الزامات/), "تصحیح مصنوعی مستند"); await userEvent.click(screen.getByRole("button", { name: "ذخیره الزامات مستند" })); await screen.findByText(/نسخه یا شرایط فعال‌سازی تغییر کرده/); expect(api.saveProviderRequirement).toHaveBeenCalledTimes(1); expect(screen.getByRole("button", { name: "ذخیره الزامات مستند" })).toBeDisabled();
});
it("does not request requirements without the separate catalog permission", () => { renderWithAuth(<ProviderRequirementsPage />, { user: aPharmacistUser({ role: "admin", permissions: [] }) }); expect(screen.getByText("مجوز فعلی این عملیات وجود ندارد.")).toBeInTheDocument(); expect(api.listProviderRequirements).not.toHaveBeenCalled(); });
