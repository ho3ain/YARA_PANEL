import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderRolesPage from "./ProviderRolesPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as api from "../../api/providerAdministrationApi";
jest.mock("../../api/providerAdministrationApi");
const user=aPharmacistUser({role:"super_admin",permissions:["provider.delegation.manage"]});
const role={role_id:"role-1",title:"بازبین مصنوعی",active:true,version:4,permissions:["provider.review.read"]};
const detail={role,members:[],history:[]};
beforeEach(()=>{jest.clearAllMocks();api.listDelegatedProviderRoles.mockResolvedValue({items:[role],delegatable_permissions:["provider.review.read","provider.review.approve"]});api.readDelegatedProviderRole.mockResolvedValue(detail);api.saveDelegatedProviderRole.mockResolvedValue(role);api.assignDelegatedProviderRole.mockResolvedValue({version:1});});
it("does not request delegation data for a non-superadmin even with review permission",()=>{
 renderWithAuth(<ProviderRolesPage/>,{user:aPharmacistUser({role:"admin",permissions:["provider.review.approve"]})});expect(api.listDelegatedProviderRoles).not.toHaveBeenCalled();expect(screen.getByText(/فقط برای سوپرادمین/)).toBeInTheDocument();
});
it("creates a named scoped role with an attributable reason and version zero",async()=>{
 renderWithAuth(<ProviderRolesPage/>,{user});await screen.findByText(/بازبین مصنوعی — نسخه/);
 await userEvent.type(screen.getByLabelText(/^عنوان نقش/),"بازبین محدود");await userEvent.click(screen.getByLabelText("مشاهده پرونده‌ها"));await userEvent.type(screen.getByLabelText(/^دلیل تغییر نقش/),"واگذاری مصنوعی آزمون");
 await userEvent.click(screen.getByRole("button",{name:"ذخیره نقش مستند"}));await waitFor(()=>expect(api.saveDelegatedProviderRole).toHaveBeenCalledWith(null,{title:"بازبین محدود",active:true,permissions:["provider.review.read"],expected_version:0,reason:"واگذاری مصنوعی آزمون"}));
 expect(await screen.findByText(/تغییر قابل‌انتساب در سرور ثبت شد/)).toBeInTheDocument();
});
it("assigns an existing staff account without creating another user",async()=>{
 renderWithAuth(<ProviderRolesPage/>,{user});await userEvent.click(await screen.findByText(/بازبین مصنوعی — نسخه/));
 await userEvent.type(await screen.findByLabelText("شناسه حساب کارمند موجود"),"staff-1");await userEvent.type(screen.getByLabelText("دلیل واگذاری یا لغو نقش"),"واگذاری محدود");
 await userEvent.click(screen.getByRole("button",{name:"واگذاری نقش"}));await waitFor(()=>expect(api.assignDelegatedProviderRole).toHaveBeenCalledWith("role-1",{user_id:"staff-1",active:true,expected_version:0,reason:"واگذاری محدود"}));
});
it("does not silently replay a stale role update",async()=>{
 api.saveDelegatedProviderRole.mockRejectedValue({status:409});renderWithAuth(<ProviderRolesPage/>,{user});await userEvent.click(await screen.findByText(/بازبین مصنوعی — نسخه/));
 await userEvent.type(await screen.findByLabelText(/^دلیل تغییر نقش/),"ویرایش آزمون");await userEvent.click(screen.getByRole("button",{name:"ذخیره نقش مستند"}));
 expect(await screen.findByText(/نسخه یا عنوان نقش تغییر کرده/)).toBeInTheDocument();expect(screen.getByRole("button",{name:"ذخیره نقش مستند"})).toBeDisabled();expect(api.saveDelegatedProviderRole).toHaveBeenCalledTimes(1);
});

it("requires the current delegation-management permission even for a superadmin",()=>{renderWithAuth(<ProviderRolesPage/>,{user:aPharmacistUser({role:"super_admin",permissions:[]})});expect(api.listDelegatedProviderRoles).not.toHaveBeenCalled();});
