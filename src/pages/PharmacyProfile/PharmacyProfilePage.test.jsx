import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyProfilePage from "./PharmacyProfilePage";
import * as userProfileApi from "../../api/userProfileApi";
import * as pharmacyApi from "../../api/pharmacyApi";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

jest.mock("../../api/userProfileApi");
jest.mock("../../api/pharmacyApi");

describe("PharmacyProfilePage (server-owned profile, honest states)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    // the branches section hits the REAL GET /pharmacy/branch/by-pharmacy/{id}
    pharmacyApi.listBranches.mockResolvedValue({ data: [] });
  });

  it("renders profile + pharmacy loaded from the real APIs", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", last_name: "محمدی", phone_number: "0912", national_code: "0012" },
    });
    pharmacyApi.listPharmacies.mockResolvedValue({
      data: [{ pharmacy_id: "ph1", name: "داروخانه یارا", phone_number: "021" }],
    });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("سارا")).toBeInTheDocument();
    expect(screen.getByText("داروخانه یارا")).toBeInTheDocument();
    // Nothing may be restored from localStorage (removed source of truth).
    expect(localStorage.getItem("pharmacy_profile")).toBeNull();
  });

  it("no pharmacy yet → explicit info state, no invented rows", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.listPharmacies.mockResolvedValue({ data: [] });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByText(/هنوز داروخانه‌ای به حساب شما متصل نشده/),
    ).toBeInTheDocument();
  });

  it("API failure renders the retry state and retry recovers", async () => {
    userProfileApi.getPharmacistProfile
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: { first_name: "سارا" } });
    pharmacyApi.listPharmacies
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: [] });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByText(/دریافت اطلاعات پروفایل ناموفق بود/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText("تلاش مجدد"));

    expect(await screen.findByText("سارا")).toBeInTheDocument();
  });

  it("a failed save is surfaced (rollback), never swallowed as success", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا" },
    });
    pharmacyApi.listPharmacies.mockResolvedValue({ data: [] });
    userProfileApi.updatePharmacistProfile.mockRejectedValue(new Error("fail"));

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("سارا")).toBeInTheDocument();

    const editButtons = screen.getAllByText("ویرایش");
    await userEvent.click(editButtons[0]);

    const input = screen.getByDisplayValue("سارا");
    await userEvent.clear(input);
    await userEvent.type(input, "نیما");
    await userEvent.click(screen.getByText("ذخیره"));

    expect(
      await screen.findByText(/ذخیرهٔ تغییرات پروفایل ناموفق بود/),
    ).toBeInTheDocument();
    expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalled();
  });

  // ------------------------------------------------- OPS-072 license_number
  it("OPS-072: the pharmacist license_number field is rendered and saved through the canonical PATCH", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", last_name: "محمدی", license_number: "PH-111" },
    });
    pharmacyApi.listPharmacies.mockResolvedValue({ data: [] });
    userProfileApi.updatePharmacistProfile.mockResolvedValue({ data: {} });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("PH-111")).toBeInTheDocument();

    // field order in the pharmacist section: نام، نام خانوادگی، شماره پروانه
    await userEvent.click((await screen.findAllByRole("button", { name: "ویرایش" }))[2]);
    const input = screen.getByDisplayValue("PH-111");
    await userEvent.clear(input);
    await userEvent.type(input, "PH-999");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalledWith({
        license_number: "PH-999",
      }),
    );
  });

  it("OPS-072: the discarded-at-registration phone/national_code no-ops are GONE from the pharmacist section", () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", license_number: "PH-111" },
    });
    pharmacyApi.listPharmacies.mockResolvedValue({ data: [] });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    return screen.findByText("سارا").then(() => {
      // user_profiles.pharmacists has NO phone/national_code columns — these
      // fields were silently stripped server-side (dead affordances)
      expect(screen.queryByText("شماره تماس")).not.toBeInTheDocument();
      expect(screen.queryByText("کد ملی")).not.toBeInTheDocument();
    });
  });

  it("OPS-072: a 404 (no profile yet) shows the FIRST-SAVE form, not a dead error", async () => {
    userProfileApi.getPharmacistProfile.mockRejectedValue(
      Object.assign(new Error("not found"), { status: 404 }),
    );
    pharmacyApi.listPharmacies.mockResolvedValue({ data: [] });
    userProfileApi.updatePharmacistProfile.mockResolvedValue({ data: {} });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByText(/ساخت پروفایل داروساز/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/پروفایل شما هنوز ساخته نشده است/),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("نام *"), "نیما");
    await userEvent.type(screen.getByLabelText("نام خانوادگی *"), "راد");
    await userEvent.type(
      screen.getByLabelText("شماره پروانه داروساز"),
      "PH-777",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ذخیره و ساخت پروفایل/ }),
    );

    await waitFor(() =>
      expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalledWith({
        first_name: "نیما",
        last_name: "راد",
        license_number: "PH-777",
      }),
    );
  });

  it("OPS-072: branches render from the REAL branch API — empty stays empty", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا" },
    });
    pharmacyApi.listPharmacies.mockResolvedValue({
      data: [{ pharmacy_id: "ph1", name: "داروخانه یارا" }],
    });
    pharmacyApi.listBranches.mockResolvedValue({
      data: [{ branch_id: "b1", branch_name: "شعبهٔ سعادت‌آباد", address: "سعادت‌آباد" }],
    });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("شعبهٔ سعادت‌آباد")).toBeInTheDocument();
    expect(pharmacyApi.listBranches).toHaveBeenCalledWith("ph1");
  });
});
