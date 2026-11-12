import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProfessionalActivityControl from "./ProfessionalActivityControl";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerAdministrationApi";
jest.mock("../../api/providerAdministrationApi");
const user = aPharmacistUser({role:"admin", permissions:["provider.activity.manage"]});
const current = {version:7,eligibility_status:"active"};
beforeEach(()=>{jest.clearAllMocks();api.getProfessionalActivity.mockResolvedValue(current);api.changeProfessionalActivity.mockResolvedValue({...current,version:8,eligibility_status:"suspended"});});
it("does not fetch professional data without the separate permission",()=>{
  renderWithAuth(<ProfessionalActivityControl userId="provider-1"/>,{user:aPharmacistUser({role:"support",permissions:[]})});
  expect(api.getProfessionalActivity).not.toHaveBeenCalled();expect(screen.queryByText("فعالیت حرفه‌ای")).not.toBeInTheDocument();
});
it("requires confirmation and reason and sends only professional status plus current CAS",async()=>{
  renderWithAuth(<ProfessionalActivityControl userId="provider-1"/>,{user});
  await waitFor(()=>expect(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"})).toBeEnabled());
  await userEvent.click(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"}));
  const confirm=screen.getByRole("button",{name:"تأیید و قطع فعالیت حرفه‌ای"});expect(confirm).toBeDisabled();
  expect(screen.getByText(/این عملیات با مسدودکردن کل حساب متفاوت است/)).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("دلیل لغو فعالیت"),"دلیل مصنوعی آزمون");await userEvent.click(confirm);
  await waitFor(()=>expect(api.changeProfessionalActivity).toHaveBeenCalledWith("provider-1",{expected_version:7,status:"suspended",reason:"دلیل مصنوعی آزمون"}));
  expect(await screen.findByText(/فعالیت حرفه‌ای لغو شد/)).toBeInTheDocument();
});
it("conflict blocks resubmission until an explicit successful server refresh",async()=>{
  api.changeProfessionalActivity.mockRejectedValue({status:409});
  renderWithAuth(<ProfessionalActivityControl userId="provider-1"/>,{user});
  await waitFor(()=>expect(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"})).toBeEnabled());
  await userEvent.click(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"}));
  await userEvent.type(screen.getByLabelText("دلیل لغو فعالیت"),"دلیل آزمون");await userEvent.click(screen.getByRole("button",{name:"تأیید و قطع فعالیت حرفه‌ای"}));
  expect(await screen.findByText(/نسخه فعالیت تغییر کرده/)).toBeInTheDocument();expect(screen.getByRole("button",{name:"تأیید و قطع فعالیت حرفه‌ای"})).toBeDisabled();expect(api.changeProfessionalActivity).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole("button",{name:"انصراف"}));api.getProfessionalActivity.mockResolvedValue({...current,version:9});
  await userEvent.click(await screen.findByRole("button",{name:"دریافت وضعیت فعالیت از سرور"}));
  await waitFor(()=>expect(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"})).toBeEnabled());
});
it("retains a permission failure as an error rather than reporting success",async()=>{
  api.getProfessionalActivity.mockRejectedValue({status:403});renderWithAuth(<ProfessionalActivityControl userId="provider-1"/>,{user});
  expect(await screen.findByText(/دریافت یا لغو فعالیت انجام نشد/)).toBeInTheDocument();expect(screen.getByRole("button",{name:"لغو فعالیت حرفه‌ای"})).toBeDisabled();
});
