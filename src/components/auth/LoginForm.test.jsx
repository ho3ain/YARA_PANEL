/**
 * LoginForm — the panel's front door.
 *
 * Regression cover for two real defects:
 *
 * 1. REDIRECT: the form hard-coded navigate("/dashboard"). `/dashboard` is a
 *    legacy alias route that always redirects to `/pharmacy`, so admin, support
 *    and doctor landed on the pharmacy workspace's «۴۰۳ دسترسی مجاز نیست» page
 *    immediately after a SUCCESSFUL login (only a pharmacist arrived anywhere
 *    useful). Verified live in a browser before the fix. The form now navigates
 *    to "/" — the router's HomeRedirect, which resolves through
 *    defaultWorkspacePath(user.role), the same single source of truth the route
 *    guards use.
 *
 * 2. LANGUAGE: every string on this door was untranslated template copy
 *    ("Login", "Email", "Password", "Invalid email or password") inside an
 *    otherwise Persian-first RTL panel that also misdescribed the product as a
 *    "pharmacist dashboard".
 *
 * The auth flow itself stays mocked at the API boundary (authApi.login) — no
 * test here fabricates a session: loginUser/loadUser are asserted to be called
 * with what the server returned.
 */
import { Route, Routes } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth } from "../../testUtils/renderWithAuth";
import { defaultWorkspacePath, workspacesForRole } from "../../auth/access";
import LoginForm from "./LoginForm";

jest.mock("../../api/authApi");

// eslint-disable-next-line import/first
import { login } from "../../api/authApi";

function renderDoor(role = "admin") {
  return renderWithAuth(
    <Routes>
      <Route path="/login" element={<LoginForm />} />
      <Route path="/" element={<div>role-aware-home</div>} />
      <Route path="/dashboard" element={<div>legacy-dashboard-alias</div>} />
      <Route path="/pharmacy" element={<div>pharmacy-workspace</div>} />
    </Routes>,
    { route: "/login", user: { user_id: "u-1", role, permissions: [] } },
  );
}

describe("LoginForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("is Persian-first: no untranslated template copy on the door", () => {
    renderDoor();

    // MUI puts the required asterisk inside the <label>, hence prefix matching.
    expect(screen.getByLabelText(/^ایمیل/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^رمز عبور/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ورود" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Email/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Password/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Login" })).not.toBeInTheDocument();
  });

  it("sends the credentials to the real login endpoint and stores what the server returned", async () => {
    login.mockResolvedValue({ data: { access_token: "a.t", refresh_token: "r.t" } });
    const { mockAuth } = renderDoor();

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "ops@yara.example");
    await userEvent.type(screen.getByLabelText(/^رمز عبور/), "secret-1");
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));

    await waitFor(() => expect(login).toHaveBeenCalledWith({
      email: "ops@yara.example",
      password: "secret-1",
    }));
    expect(mockAuth.loginUser).toHaveBeenCalledWith({ access_token: "a.t", refresh_token: "r.t" });
    expect(mockAuth.loadUser).toHaveBeenCalled();
  });

  it("lands on the role-aware home, never on the legacy /dashboard → /pharmacy alias", async () => {
    login.mockResolvedValue({ data: { access_token: "a.t", refresh_token: "r.t" } });
    renderDoor("admin");

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "admin@yara.example");
    await userEvent.type(screen.getByLabelText(/^رمز عبور/), "secret-1");
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));

    expect(await screen.findByText("role-aware-home")).toBeInTheDocument();
    expect(screen.queryByText("legacy-dashboard-alias")).not.toBeInTheDocument();
    expect(screen.queryByText("pharmacy-workspace")).not.toBeInTheDocument();
  });

  it("shows the server's own refusal message, and a Persian fallback when it sends none", async () => {
    login.mockRejectedValueOnce({ response: { data: { message: "ACCOUNT_LOCKED" } } });
    renderDoor();

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "admin@yara.example");
    await userEvent.type(screen.getByLabelText(/^رمز عبور/), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));

    expect(await screen.findByText("ACCOUNT_LOCKED")).toBeInTheDocument();

    login.mockRejectedValueOnce(new Error("network"));
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText("ایمیل یا رمز عبور نادرست است.")).toBeInTheDocument();
  });

  it('the home route it targets resolves per role (why "/" is safe for everyone)', () => {
    // "/" renders HomeRedirect → defaultWorkspacePath(user.role). These are the
    // values that decide where each role actually lands.
    expect(defaultWorkspacePath("admin")).toBe("/admin");
    expect(defaultWorkspacePath("support")).toBe("/support");
    expect(defaultWorkspacePath("pharmacist")).toBe("/pharmacy");
    expect(defaultWorkspacePath("doctor")).toBe("/doctor");
    expect(defaultWorkspacePath("patient")).toBeNull();
    expect(defaultWorkspacePath(undefined)).toBeNull();
    // A pharmacist still ends up exactly where the old alias sent them.
    expect(workspacesForRole("pharmacist").map((w) => w.path)).toEqual(["/pharmacy"]);
  });
});
