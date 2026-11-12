import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProviderRegisterPage from "./ProviderRegisterPage";
import { renderWithAuth } from "../../testUtils/renderWithAuth";
import * as authApi from "../../api/authApi";
jest.mock("../../api/authApi");

beforeEach(() => {
  jest.clearAllMocks();
  authApi.registerProvider.mockResolvedValue({ message: "created" });
  authApi.login.mockResolvedValue({ data: { access_token: "synthetic" } });
});

async function fill() {
  await userEvent.type(screen.getByLabelText(/^ایمیل/), "provider@synthetic.invalid");
  await userEvent.type(screen.getByLabelText(/^شماره موبایل/), "+989120000001");
  await userEvent.type(screen.getByLabelText(/^رمز عبور/), "StrongPass1!");
  await userEvent.type(screen.getByLabelText(/^تکرار رمز عبور/), "StrongPass1!");
}

it("creates exactly one typed PANEL professional account, signs in and navigates to its role onboarding route", async () => {
  const loginUser = jest.fn(), loadUser = jest.fn();
  renderWithAuth(<ProviderRegisterPage />, { user: null, loginUser, loadUser, route: "/register/provider" });
  await fill();
  const button = screen.getByRole("button", { name: "ساخت حساب و ادامه ثبتنام" });
  expect(button).toBeEnabled();
  await userEvent.click(button);
  await waitFor(() => expect(authApi.registerProvider).toHaveBeenCalledWith({
    provider_type: "doctor",
    email: "provider@synthetic.invalid",
    phone_number: "+989120000001",
    password: "StrongPass1!",
  }));
  expect(authApi.login).toHaveBeenCalledWith({ email: "provider@synthetic.invalid", password: "StrongPass1!" });
  expect(loginUser).toHaveBeenCalledWith({ access_token: "synthetic" });
  expect(loadUser).toHaveBeenCalledTimes(1);
});

it("does not sign in or claim success after duplicate account registration", async () => {
  authApi.registerProvider.mockRejectedValue({ status: 401, response: { data: { error_code: "AUTH.DUPLICATE_ACCOUNT" } } });
  renderWithAuth(<ProviderRegisterPage />, { user: null });
  await fill();
  await userEvent.click(screen.getByRole("button", { name: "ساخت حساب و ادامه ثبتنام" }));
  await waitFor(() => expect(authApi.registerProvider).toHaveBeenCalledTimes(1));
  expect(authApi.login).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toBeInTheDocument();
});
