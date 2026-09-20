/**
 * RegisterForm — pharmacist registration (the only registration the panel exposes).
 *
 * Contract facts under test (mirrored from the backend, never invented):
 *   - POST /auth/register/pharmacist accepts EXACTLY {email, phone_number,
 *     password} — no confirm field, no license_number (OPS-072).
 *   - The five password rules come from RegisterDto; the live checklist must
 *     mirror exactly those five, no more, no fewer.
 *   - Duplicate email OR phone → AUTH.DUPLICATE_ACCOUNT → ONE combined Persian
 *     message (the backend deliberately does not reveal which one matched).
 *   - Existing success flow preserved: register → auto-login → dialog →
 *     «ادامه و تکمیل پروفایل» → /user-profile.
 */
import { Route, Routes } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth } from "../../testUtils/renderWithAuth";
import { AUTH_MESSAGES } from "../../utils/authErrors";
import RegisterForm from "./RegisterForm";

jest.mock("../../api/authApi");

// eslint-disable-next-line import/first
import { registerPharmacist, login } from "../../api/authApi";

const STRONG = "Abc123!@"; // satisfies all five RegisterDto rules

function renderRegister() {
  return renderWithAuth(
    <Routes>
      <Route path="/register" element={<RegisterForm />} />
      <Route path="/user-profile" element={<div>user-profile-target</div>} />
    </Routes>,
    { route: "/register", user: null },
  );
}

async function fillAll({ email = "new@yara.example", phone = "+989123456789", password = STRONG, confirm = STRONG } = {}) {
  await userEvent.type(screen.getByLabelText(/^ایمیل/), email);
  await userEvent.type(screen.getByLabelText(/^شمارهٔ موبایل/), phone);
  await userEvent.type(screen.getByLabelText(/^رمز عبور/), password);
  await userEvent.type(screen.getByLabelText(/^تکرار رمز عبور/), confirm);
}

describe("RegisterForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("is Persian-first with confirm-password present and no English template copy", () => {
    renderRegister();

    expect(screen.getByLabelText(/^ایمیل/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^شمارهٔ موبایل/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^رمز عبور/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^تکرار رمز عبور/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ایجاد حساب" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Email/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register" })).not.toBeInTheDocument();
  });

  it("keeps the submit button locked until every backend rule is mirrored client-side", async () => {
    renderRegister();
    const submit = screen.getByRole("button", { name: "ایجاد حساب" });

    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "new@yara.example");
    await userEvent.type(screen.getByLabelText(/^شمارهٔ موبایل/), "+989123456789");
    await userEvent.type(screen.getByLabelText(/^رمز عبور/), STRONG);
    expect(submit).toBeDisabled(); // confirm still missing

    await userEvent.type(screen.getByLabelText(/^تکرار رمز عبور/), STRONG);
    expect(submit).toBeEnabled();
  });

  it("shows the five backend criteria live, and exactly five", async () => {
    renderRegister();

    await userEvent.type(screen.getByLabelText(/^رمز عبور/), "abc");

    // 4 unmet criteria rendered as list items with the close icon...
    expect(screen.getAllByText("حداقل ۸ کاراکتر")).toHaveLength(1);
    expect(screen.getAllByText("حداقل یک حرف بزرگ انگلیسی")).toHaveLength(1);
    expect(screen.getAllByText("حداقل یک عدد")).toHaveLength(1);
    expect(screen.getAllByText("حداقل یک کاراکتر ویژه")).toHaveLength(1);
    expect(screen.getAllByText("حداقل یک حرف کوچک انگلیسی")).toHaveLength(1);
    // ...and the strength caption says 1 of 5 (lowercase satisfied).
    expect(screen.getByText(/۱ از ۵/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/^رمز عبور/), "123!@".concat("ABC"));
    expect(screen.getByText(/۵ از ۵/)).toBeInTheDocument();
    expect(screen.getByText(/قوی/)).toBeInTheDocument();
  });

  it("blocks mismatched confirmation before any request", async () => {
    renderRegister();

    await fillAll({ confirm: "Xyz123!!" });

    // The button stays locked while the confirmation mismatches.
    expect(screen.getByRole("button", { name: "ایجاد حساب" })).toBeDisabled();

    // An Enter-key submit still goes through handleSubmit — and is blocked there.
    await userEvent.type(screen.getByLabelText(/^تکرار رمز عبور/), "{enter}");

    expect(await screen.findByText("رمزهای عبور یکسان نیستند.")).toBeInTheDocument();
    expect(registerPharmacist).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
  });

  it("sends EXACTLY the RegisterDto shape on success, auto-logs-in and preserves the dialog → /user-profile flow", async () => {
    registerPharmacist.mockResolvedValue({ data: { message: "created" } });
    login.mockResolvedValue({ data: { access_token: "a.t", refresh_token: "r.t" } });
    const { mockAuth } = renderRegister();

    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "ایجاد حساب" }));

    await waitFor(() => expect(registerPharmacist).toHaveBeenCalledWith({
      email: "new@yara.example",
      phone_number: "+989123456789",
      password: STRONG,
    }));
    // No confirm field, no license_number on the wire.
    const payload = registerPharmacist.mock.calls[0][0];
    expect(Object.keys(payload).sort()).toEqual(["email", "password", "phone_number"]);

    await waitFor(() => expect(login).toHaveBeenCalledWith({
      email: "new@yara.example",
      password: STRONG,
    }));
    expect(mockAuth.loginUser).toHaveBeenCalledWith({ access_token: "a.t", refresh_token: "r.t" });

    expect(await screen.findByText("ثبت‌نام با موفقیت انجام شد")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "ادامه و تکمیل پروفایل" }));
    expect(await screen.findByText("user-profile-target")).toBeInTheDocument();
  });

  it("maps AUTH.DUPLICATE_ACCOUNT to the combined Persian message (no existence oracle)", async () => {
    registerPharmacist.mockRejectedValue({
      code: "AUTH.DUPLICATE_ACCOUNT",
      status: 401,
      message: "Email or phone number already in use",
      raw: {},
    });
    renderRegister();

    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "ایجاد حساب" }));

    expect(await screen.findByText(AUTH_MESSAGES.duplicateAccount)).toBeInTheDocument();
    // Inputs are preserved for correction.
    expect(screen.getByLabelText(/^ایمیل/)).toHaveValue("new@yara.example");
    // No auto-login after a failed registration.
    expect(login).not.toHaveBeenCalled();
  });

  it("shows an honest generic message on server failure — never the raw error, never a fake success", async () => {
    registerPharmacist.mockRejectedValue({
      code: "INTERNAL_ERROR",
      status: 500,
      message: "internal stack trace",
      raw: {},
    });
    renderRegister();

    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "ایجاد حساب" }));

    expect(await screen.findByText(AUTH_MESSAGES.serverError)).toBeInTheDocument();
    expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();
    expect(screen.queryByText("ثبت‌نام با موفقیت انجام شد")).not.toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });
});
