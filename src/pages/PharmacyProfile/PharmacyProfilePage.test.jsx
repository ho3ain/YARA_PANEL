import { screen } from "@testing-library/react";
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
});
