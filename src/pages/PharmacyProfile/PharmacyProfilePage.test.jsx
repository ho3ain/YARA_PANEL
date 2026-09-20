import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyProfilePage from "./PharmacyProfilePage";
import * as userProfileApi from "../../api/userProfileApi";
import * as pharmacyApi from "../../api/pharmacyApi";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

jest.mock("../../api/userProfileApi");
jest.mock("../../api/pharmacyApi");

/** The normalized error envelope the real API client rejects with. */
const apiError = (code, status) => ({ code, status, message: code, raw: {} });
const notFound = () => ({ code: "PHARMACY_NOT_FOUND", status: 404, message: "x", raw: {} });

const PHARMACY = {
  pharmacy_id: "ph1",
  name: "داروخانه یارا",
  license_number: "LIC-1",
  phone_number: "021",
  email: "ph@yara.example",
  address: "تهران",
  latitude: "35.7",
  longitude: "51.4",
  is_active: true,
  organization_id: "org-1",
};

describe("PharmacyProfilePage (server-owned profile, honest states)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    // the branches section hits the REAL GET /pharmacy/branch/by-pharmacy/{id}
    pharmacyApi.listBranches.mockResolvedValue({ data: [] });
    pharmacyApi.getMyPharmacy.mockRejectedValue(notFound());
  });

  it("renders profile + the SERVER-DERIVED pharmacy (GET /pharmacy/me — never the open search list)", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", last_name: "محمدی" },
    });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("سارا")).toBeInTheDocument();
    expect(screen.getByText("داروخانه یارا")).toBeInTheDocument();
    expect(pharmacyApi.getMyPharmacy).toHaveBeenCalled();
    // the mis-scoped "first row of the global list" read must never happen
    expect(pharmacyApi.listPharmacies).not.toHaveBeenCalled();
    // Nothing may be restored from localStorage (removed source of truth).
    expect(localStorage.getItem("pharmacy_profile")).toBeNull();
  });

  it("no pharmacy yet (404) → the REAL creation form — no invented rows", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByRole("heading", { name: "ثبت داروخانه" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/هنوز داروخانه‌ای به حساب شما متصل نیست/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("نام داروخانه *")).toBeInTheDocument();
    expect(screen.getByLabelText("شماره پروانه *")).toBeInTheDocument();
  });

  it("API failure renders the retry state and retry recovers", async () => {
    userProfileApi.getPharmacistProfile
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ data: { first_name: "سارا" } });
    pharmacyApi.getMyPharmacy
      .mockRejectedValueOnce(new Error("network"))
      .mockRejectedValueOnce(notFound());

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
    userProfileApi.updatePharmacistProfile.mockRejectedValue(
      apiError("INTERNAL_ERROR", 500),
    );

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("سارا")).toBeInTheDocument();

    const editButtons = screen.getAllByText("ویرایش");
    await userEvent.click(editButtons[0]);

    const input = screen.getByDisplayValue("سارا");
    await userEvent.clear(input);
    await userEvent.type(input, "نیما");
    await userEvent.click(screen.getByText("ذخیره"));

    expect(
      await screen.findByText(/سرور در پردازش این درخواست دچار مشکل شد/),
    ).toBeInTheDocument();
    // no fake success, and the field stays open with the entered value
    expect(screen.queryByText("پروفایل شما ذخیره شد.")).toBeNull();
    expect(screen.getByDisplayValue("نیما")).toBeInTheDocument();
    expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalled();
  });

  // ------------------------------------------------- OPS-072 license_number
  it("OPS-072: the pharmacist license_number field is rendered and saved through the canonical PATCH", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", last_name: "محمدی", license_number: "PH-111" },
    });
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

  it("OPS-072: the discarded-at-registration phone/national_code no-ops are GONE from the pharmacist section", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({
      data: { first_name: "سارا", license_number: "PH-111" },
    });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    await screen.findByText("سارا");
    // user_profiles.pharmacists has NO phone/national_code columns — these
    // fields were silently stripped server-side (dead affordances)
    expect(screen.queryByText("شماره تماس")).not.toBeInTheDocument();
    expect(screen.queryByText("کد ملی")).not.toBeInTheDocument();
  });

  it("OPS-072: a 404 (no profile yet) shows the FIRST-SAVE form, not a dead error", async () => {
    userProfileApi.getPharmacistProfile.mockRejectedValue(
      Object.assign(new Error("not found"), { status: 404 }),
    );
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
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.listBranches.mockResolvedValue({
      data: [{ branch_id: "b1", branch_name: "شعبهٔ سعادت‌آباد", address: "سعادت‌آباد" }],
    });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("شعبهٔ سعادت‌آباد")).toBeInTheDocument();
    expect(pharmacyApi.listBranches).toHaveBeenCalledWith("ph1");
  });

  // ------------------------------------------------------- PHR Phase-3 (18)
  it("PHR-014: saving a pharmacy field shows «در حال ذخیره…», fires the scoped PATCH, and reports success only after the real response", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    let resolveSave;
    pharmacyApi.updatePharmacy.mockImplementation(
      () => new Promise((resolve) => { resolveSave = resolve; }),
    );

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    // pharmacy-section fields start after the 3 pharmacist fields
    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[3]); // نام داروخانه
    const input = screen.getByDisplayValue("داروخانه یارا");
    await userEvent.clear(input);
    await userEvent.type(input, "داروخانه مرکزی");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    // in-flight: the honest saving label, and NO success yet
    expect(await screen.findByText("در حال ذخیره…")).toBeInTheDocument();
    expect(screen.queryByText("پروفایل داروخانه ذخیره شد.")).toBeNull();
    expect(pharmacyApi.updatePharmacy).toHaveBeenCalledWith("ph1", {
      name: "داروخانه مرکزی",
    });

    resolveSave({ data: { ...PHARMACY, name: "داروخانه مرکزی" } });
    expect(await screen.findByText("پروفایل داروخانه ذخیره شد.")).toBeInTheDocument();
  });

  it("PHR-014 (2): a duplicate pharmacy license_number (409) — including the race that lands on the DB unique constraint — surfaces the exact Persian message with NO owner leak", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.updatePharmacy.mockRejectedValue(apiError("CONFLICT", 409));

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[4]); // شماره پروانه
    const input = screen.getByDisplayValue("LIC-1");
    await userEvent.clear(input);
    await userEvent.type(input, "LIC-TAKEN");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    expect(
      await screen.findByText("این شماره پروانه قبلاً ثبت شده است."),
    ).toBeInTheDocument();
    // no existence/ownership leak of the pharmacy holding the license
    expect(screen.queryByText(/داروخانهٔ دیگری/i)).toBeNull();
    // no fake success
    expect(screen.queryByText("پروفایل داروخانه ذخیره شد.")).toBeNull();
  });

  it("PHR: re-saving the SAME license is not a duplicate — the save succeeds", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.updatePharmacy.mockResolvedValue({ data: PHARMACY });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[4]); // شماره پروانه
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    expect(await screen.findByText("پروفایل داروخانه ذخیره شد.")).toBeInTheDocument();
    expect(screen.queryByText("این شماره پروانه قبلاً ثبت شده است.")).toBeNull();
  });

  it("PHR: a non-owner member's PATCH is rejected by the server (PHA-003) — honest owner-only message, no fake save", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.updatePharmacy.mockRejectedValue(apiError("FORBIDDEN", 403));

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[3]);
    const input = screen.getByDisplayValue("داروخانه یارا");
    await userEvent.clear(input);
    await userEvent.type(input, "تلاش کارمند");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    expect(
      await screen.findByText("فقط مالک داروخانه می‌تواند این اطلاعات را ویرایش کند."),
    ).toBeInTheDocument();
  });

  it("PHR (§30): postal_code has NO backend column — no dead input is rendered and none is ever submitted", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.updatePharmacy.mockResolvedValue({ data: PHARMACY });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    expect(screen.queryByText("کد پستی")).not.toBeInTheDocument();

    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[3]);
    const input = screen.getByDisplayValue("داروخانه یارا");
    await userEvent.clear(input);
    await userEvent.type(input, "نام تازه");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(pharmacyApi.updatePharmacy).toHaveBeenCalledWith("ph1", {
        name: "نام تازه",
      }),
    );
  });

  it("PHR (§38): location IS a real backend capability — latitude/longitude edit through the scoped PATCH with DTO-mirrored bounds", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.updatePharmacy.mockResolvedValue({ data: PHARMACY });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("داروخانه یارا");

    const editButtons = screen.getAllByRole("button", { name: "ویرایش" });
    await userEvent.click(editButtons[8]); // عرض جغرافیایی
    const input = screen.getByDisplayValue("35.7");
    await userEvent.clear(input);
    await userEvent.type(input, "35.9");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(pharmacyApi.updatePharmacy).toHaveBeenCalledWith("ph1", {
        latitude: 35.9,
      }),
    );
  });

  it("PHR (§35): branch creation rides the REAL POST /pharmacy/branch with the SERVER-DERIVED pharmacy_id", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.createBranch.mockResolvedValue({ data: { branch_id: "b2" } });

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await userEvent.click(await screen.findByRole("button", { name: "ثبت شعبه" }));

    await userEvent.type(screen.getByLabelText("نام شعبه *"), "شعبهٔ ونک");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره شعبه" }));

    await waitFor(() =>
      expect(pharmacyApi.createBranch).toHaveBeenCalledWith({
        pharmacy_id: "ph1",
        branch_name: "شعبهٔ ونک",
      }),
    );
    expect(await screen.findByText("شعبه ثبت شد.")).toBeInTheDocument();
  });

  it("PHR (§35): a non-owner branch creation is rejected by the backend — honest owner-only message", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.getMyPharmacy.mockResolvedValue({ data: PHARMACY });
    pharmacyApi.createBranch.mockRejectedValue(apiError("FORBIDDEN", 403));

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });
    await userEvent.click(await screen.findByRole("button", { name: "ثبت شعبه" }));
    await userEvent.type(screen.getByLabelText("نام شعبه *"), "شعبهٔ ونک");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره شعبه" }));

    expect(
      await screen.findByText("فقط مالک داروخانه می‌تواند شعبه ثبت کند."),
    ).toBeInTheDocument();
    expect(screen.queryByText("شعبه ثبت شد.")).toBeNull();
  });

  it("PHR: creating the pharmacy (no-pharmacy state) posts the REAL required fields and maps a duplicate license to the exact message", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: {} });
    pharmacyApi.createPharmacy.mockRejectedValue(apiError("CONFLICT", 409));

    renderWithAuth(<PharmacyProfilePage />, { user: aPharmacistUser() });

    await userEvent.type(await screen.findByLabelText("نام داروخانه *"), "داروخانه نو");
    await userEvent.type(screen.getByLabelText("شماره پروانه *"), "LIC-TAKEN");
    await userEvent.click(screen.getByRole("button", { name: "ثبت داروخانه" }));

    await waitFor(() =>
      expect(pharmacyApi.createPharmacy).toHaveBeenCalledWith({
        name: "داروخانه نو",
        license_number: "LIC-TAKEN",
      }),
    );
    expect(
      await screen.findByText("این شماره پروانه قبلاً ثبت شده است."),
    ).toBeInTheDocument();
  });
});
