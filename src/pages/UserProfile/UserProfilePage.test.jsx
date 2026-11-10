import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import UserProfilePage from "./UserProfilePage";
import * as userProfileApi from "../../api/userProfileApi";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../testUtils/renderWithAuth";

jest.mock(
  "../../components/professionals/ProfessionalPublicEditor",
  () => () => <div data-testid="public-professional-editor" />,
);
jest.mock("../../api/userProfileApi");

/** The normalized error envelope the real API client rejects with. */
const apiError = (code, status) => ({ code, status, message: code, raw: {} });

const PROFILE = {
  pharmacist_id: "p-1",
  user_id: "u-1",
  first_name: "سارا",
  last_name: "احمدی",
  license_number: "PH-111",
  email: "sara@pharmacy.example",
  phone_number: "+989121111111",
};

// The page navigates (the pharmacy-profile link) — stub react-router's hook.
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => jest.fn(),
}));

describe("UserProfilePage — PHR Phase-3 (current user only, honest capabilities)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
  });

  it("loads the CURRENT user's profile from the server and renders contact identity read-only", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: PROFILE });

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });

    expect(await screen.findByText("سارا")).toBeInTheDocument();
    expect(screen.getByText("احمدی")).toBeInTheDocument();
    expect(screen.getByText("sara@pharmacy.example")).toBeInTheDocument();
    expect(screen.getByText("+989121111111")).toBeInTheDocument();
    // identity comes from the SERVER (GET me) — nothing is stored locally
    expect(userProfileApi.getPharmacistProfile).toHaveBeenCalled();
    expect(localStorage.length).toBe(0);

    // exactly TWO editable fields (نام + نام خانوادگی) — email/phone are
    // read-only projections with NO edit affordance
    expect(screen.getAllByRole("button", { name: "ویرایش" })).toHaveLength(2);
  });

  it("PHR-014 (3): editing + saving the name fires the REAL PATCH (no user id in the body) and reports success only after the response", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: PROFILE });
    let resolveSave;
    userProfileApi.updatePharmacistProfile.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("سارا");

    await userEvent.click(screen.getAllByRole("button", { name: "ویرایش" })[0]);
    const input = screen.getByDisplayValue("سارا");
    await userEvent.clear(input);
    await userEvent.type(input, "مریم");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    // in-flight: honest saving label, NO success yet
    expect(await screen.findByText("در حال ذخیره…")).toBeInTheDocument();
    expect(screen.queryByText("پروفایل شما ذخیره شد.")).toBeNull();
    expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalledWith({
      first_name: "مریم",
    });

    resolveSave({ data: { ...PROFILE, first_name: "مریم" } });
    expect(
      await screen.findByText("پروفایل شما ذخیره شد."),
    ).toBeInTheDocument();
  });

  it("a failed save surfaces the honest server message — never a fake success, the value stays for retry", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: PROFILE });
    userProfileApi.updatePharmacistProfile.mockRejectedValue(
      apiError("INTERNAL_ERROR", 500),
    );

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("سارا");

    await userEvent.click(screen.getAllByRole("button", { name: "ویرایش" })[1]);
    const input = screen.getByDisplayValue("احمدی");
    await userEvent.clear(input);
    await userEvent.type(input, "راد");
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    expect(
      await screen.findByText(/سرور در پردازش این درخواست دچار مشکل شد/),
    ).toBeInTheDocument();
    expect(screen.queryByText("پروفایل شما ذخیره شد.")).toBeNull();
    expect(screen.getByDisplayValue("راد")).toBeInTheDocument();
  });

  it("§44/§46/§49 truthfulness: private identity and password remain honest; public media has a dedicated editor", async () => {
    userProfileApi.getPharmacistProfile.mockResolvedValue({ data: PROFILE });

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });
    await screen.findByText("سارا");

    // no dead inputs for capabilities the backend does not have
    expect(screen.queryByLabelText(/کد ملی/)).toBeNull();
    expect(screen.queryByLabelText(/رمز/)).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /آواتار|بارگذاری|انتخاب فایل/,
        hidden: true,
      }),
    ).toBeNull();
    expect(screen.queryByLabelText(/آواتار/)).toBeNull();

    // the honest announcement IS there
    expect(
      screen.getByText(/کد ملی — فیلدی برای آن در مدل داده وجود ندارد/),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("public-professional-editor"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/endpoint خودسرویس تغییر رمز وجود ندارد/),
    ).toBeInTheDocument();
    // phone is read-only with an honest note (login identity, no update path)
    expect(
      screen.getByText(/تغییر شماره تماس در حال حاضر پشتیبانی نمی‌شود/),
    ).toBeInTheDocument();
  });

  it("a 404 (profile not created yet) renders the FIRST-SAVE form; the first PATCH creates the profile", async () => {
    userProfileApi.getPharmacistProfile.mockRejectedValue(
      apiError("NOT_FOUND", 404),
    );
    userProfileApi.updatePharmacistProfile.mockResolvedValue({ data: PROFILE });

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByRole("heading", { name: "ساخت پروفایل داروساز" }),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("نام *"), "نیما");
    await userEvent.type(screen.getByLabelText("نام خانوادگی *"), "راد");
    await userEvent.type(
      screen.getByLabelText("شماره پروانه داروساز *"),
      "PH-NEW",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ذخیره و ساخت پروفایل/ }),
    );

    await waitFor(() =>
      expect(userProfileApi.updatePharmacistProfile).toHaveBeenCalledWith({
        first_name: "نیما",
        last_name: "راد",
        license_number: "PH-NEW",
      }),
    );
  });

  it("the first-save form maps a duplicate license (409) to the exact Persian message — no fake profile", async () => {
    userProfileApi.getPharmacistProfile.mockRejectedValue(
      apiError("NOT_FOUND", 404),
    );
    userProfileApi.updatePharmacistProfile.mockRejectedValue(
      apiError("CONFLICT", 409),
    );

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });

    await userEvent.type(await screen.findByLabelText("نام *"), "نیما");
    await userEvent.type(screen.getByLabelText("نام خانوادگی *"), "راد");
    await userEvent.type(
      screen.getByLabelText("شماره پروانه داروساز *"),
      "PH-TAKEN",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ذخیره و ساخت پروفایل/ }),
    );

    expect(
      await screen.findByText("این شماره پروانه قبلاً ثبت شده است."),
    ).toBeInTheDocument();
  });

  it("a load failure renders the retry state and retry recovers", async () => {
    userProfileApi.getPharmacistProfile
      .mockRejectedValueOnce(apiError("INTERNAL_ERROR", 500))
      .mockResolvedValueOnce({ data: PROFILE });

    renderWithAuth(<UserProfilePage />, { user: aPharmacistUser() });

    expect(
      await screen.findByText(/دریافت اطلاعات پروفایل ناموفق بود/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));

    expect(await screen.findByText("سارا")).toBeInTheDocument();
  });
});
