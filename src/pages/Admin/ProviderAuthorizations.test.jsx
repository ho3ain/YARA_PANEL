import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderAuthorizations from "./ProviderAuthorizations";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerServicesApi";
jest.mock("../../api/providerServicesApi");
const application = { application_id: "application-1", approved_revision: 1, provider_type: "doctor" };
const grant = { authorization_id: "grant-1", service_type_id: "service-1", requirement_version: 3, version: 2, claim_ids: ["identity-1", "credential-1"], status: "authorized", expires_at: "2027-01-01T00:00:00Z" };
const user = aPharmacistUser({ role: "admin", permissions: ["provider.authorization.manage"] });
beforeEach(() => { jest.clearAllMocks(); api.listProviderAuthorizations.mockResolvedValue({ items: [grant], history: [] }); api.saveProviderAuthorization.mockResolvedValue({ ...grant, version: 3, status: "revoked" }); });
it("uses existing server version and explicit reason when revoking service authorization", async () => {
  renderWithAuth(<ProviderAuthorizations application={application} claims={[]} />, { user }); await userEvent.click(await screen.findByRole("button", { name: /ویرایش مجوز service-1/ }));
  await userEvent.click(screen.getByLabelText(/^وضعیت مجوز خدمت/)); await userEvent.click(screen.getByRole("option", { name: "ابطال" })); await userEvent.type(screen.getByLabelText(/^دلیل تصمیم مجوز خدمت/), "ابطال مستند مصنوعی"); await userEvent.click(screen.getByRole("button", { name: "ثبت مجوز مستند خدمت" }));
  await waitFor(() => expect(api.saveProviderAuthorization).toHaveBeenCalledWith("application-1", expect.objectContaining({ expected_version: 2, requirement_version: 3, status: "revoked", claim_ids: grant.claim_ids, reason: "ابطال مستند مصنوعی" })));
  await screen.findByText("نسخه مجوز خدمت ثبت شد.");
  await waitFor(() => expect(screen.getByRole("button", { name: "مجوز خدمت جدید" })).toBeEnabled());
});
it("separates authorization permission from catalog permission without fetching unauthorized references", async () => {
  renderWithAuth(<ProviderAuthorizations application={application} claims={[]} />, { user }); await screen.findByRole("button", { name: /ویرایش مجوز service-1/ }); expect(api.listProviderRequirements).not.toHaveBeenCalled();
});
it("does not fetch or render authorizations without the independent permission", () => { renderWithAuth(<ProviderAuthorizations application={application} claims={[]} />, { user: aPharmacistUser({ role: "admin", permissions: [] }) }); expect(api.listProviderAuthorizations).not.toHaveBeenCalled(); expect(screen.queryByText("مجوز مستقل هر خدمت")).not.toBeInTheDocument(); });
