/**
 * LoginForm — the panel's front door.
 *
 * Regression cover:
 *
 * 1. REDIRECT: the form hard-coded navigate("/dashboard"). `/dashboard` is a
 *    legacy alias route that always redirects to `/pharmacy`, so admin, support
 *    and doctor landed on the pharmacy workspace's «۴۰۳ دسترسی مجاز نیست» page
 *    immediately after a SUCCESSFUL login (only a pharmacist arrived anywhere
 *    useful). The form now navigates to "/" — the router's HomeRedirect, which
 *    resolves through defaultWorkspacePath(user.role), the same single source
 *    of truth the route guards use.
 *
 * 2. LANGUAGE: every string on this door is Persian-first (no untranslated
 *    template copy).
 *
 * 3. ERROR CONTRACT (login/register upgrade): the form no longer renders the
 *    server's raw message unchecked. Failures go through describeAuthError
 *    (utils/authErrors): a 401 is ONE secure generic message — no
 *    account-existence oracle — while 429/5xx/network each get their own
 *    honest Persian message. This deliberately supersedes the older
 *    "show the server's own refusal message" behavior.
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
import { AUTH_MESSAGES } from "../../utils/authErrors";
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

async function fillAndSubmit(email, password) {
  await userEvent.type(screen.getByLabelText(/^ایمیل/), email);
  await userEvent.type(screen.getByLabelText(/^رمز عبور/), password);
  await userEvent.click(screen.getByRole("button", { name: "ورود" }));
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

  it("redirects to password change only when the server sets must_change_password", async () => {
    login.mockResolvedValue({
      data: { access_token: "a.t", refresh_token: "r.t", must_change_password: true },
    });
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/" element={<div>role-aware-home</div>} />
        <Route path="/account/password" element={<div>must-change-password</div>} />
      </Routes>,
      { route: "/login", user: { user_id: "u-1", role: "admin", permissions: [] } },
    );

    await fillAndSubmit("admin@yara.example", "secret-1");
    expect(await screen.findByText("must-change-password")).toBeInTheDocument();
    expect(screen.queryByText("role-aware-home")).not.toBeInTheDocument();
  });

  it("lands on the role-aware home, never on the legacy /dashboard → /pharmacy alias", async () => {
    login.mockResolvedValue({ data: { access_token: "a.t", refresh_token: "r.t" } });
    renderDoor("admin");

    await fillAndSubmit("admin@yara.example", "secret-1");

    expect(await screen.findByText("role-aware-home")).toBeInTheDocument();
    expect(screen.queryByText("legacy-dashboard-alias")).not.toBeInTheDocument();
    expect(screen.queryByText("pharmacy-workspace")).not.toBeInTheDocument();
  });

  it("validates client-side before any request: empty/invalid email and empty password never reach the backend", async () => {
    renderDoor();

    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText("ایمیل را وارد کنید.")).toBeInTheDocument();
    expect(screen.getByText("رمز عبور را وارد کنید.")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "not-an-email");
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText("فرمت ایمیل صحیح نیست.")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("toggles password visibility without ever printing the value anywhere else", async () => {
    renderDoor();
    const input = screen.getByLabelText(/^رمز عبور/);

    await userEvent.type(input, "secret-1");
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: "نمایش رمز عبور" }));
    expect(input).toHaveAttribute("type", "text");

    await userEvent.click(screen.getByRole("button", { name: "پنهان کردن رمز عبور" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("shows ONE secure message for invalid credentials — never the raw server string, never an existence oracle", async () => {
    login.mockRejectedValueOnce({
      code: "AUTH.INVALID_CREDENTIALS",
      status: 401,
      message: "Invalid email or password",
      details: undefined,
      correlation_id: "req-1",
      path: "/auth/login",
      raw: {},
    });
    renderDoor();

    await fillAndSubmit("admin@yara.example", "wrong-Passw0rd!");

    expect(await screen.findByText(AUTH_MESSAGES.invalidCredentials)).toBeInTheDocument();
    expect(screen.queryByText("Invalid email or password")).not.toBeInTheDocument();
  });

  it("shows the suspension message only via the stable AUTH.ACCOUNT_SUSPENDED code", async () => {
    login.mockRejectedValueOnce({
      code: "AUTH.ACCOUNT_SUSPENDED",
      status: 401,
      message: "Account is suspended",
      details: undefined,
      correlation_id: "req-2",
      path: "/auth/login",
      raw: {},
    });
    renderDoor();

    await fillAndSubmit("staff@yara.example", "secret-1");

    expect(await screen.findByText(AUTH_MESSAGES.accountSuspended)).toBeInTheDocument();
  });

  it("shows the dedicated Persian Panel role denial without raw server text", async () => {
    login.mockRejectedValueOnce({
      code: "AUTH.PANEL_ROLE_NOT_ALLOWED",
      status: 403,
      message: "This account is not allowed to access the operations panel",
      raw: {},
    });
    renderDoor();

    await fillAndSubmit("patient@yara.example", "secret-1");

    expect(await screen.findByText(AUTH_MESSAGES.panelRoleNotAllowed)).toBeInTheDocument();
    expect(screen.queryByText(/operations panel/)).not.toBeInTheDocument();
  });

  it("maps 429, 500 and network failures to their own honest Persian messages", async () => {
    renderDoor();

    login.mockRejectedValueOnce({
      code: "TOO_MANY_REQUESTS",
      status: 429,
      message: "ThrottlerException: Too Many Requests",
      raw: {},
    });
    await fillAndSubmit("admin@yara.example", "secret-1");
    expect(await screen.findByText(AUTH_MESSAGES.rateLimited)).toBeInTheDocument();

    login.mockRejectedValueOnce({
      code: "INTERNAL_ERROR",
      status: 500,
      message: "stack trace leak should never render",
      raw: {},
    });
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText(AUTH_MESSAGES.serverError)).toBeInTheDocument();
    expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();

    login.mockRejectedValueOnce(new Error("network"));
    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText(AUTH_MESSAGES.networkError)).toBeInTheDocument();
  });

  it("clears a field error as soon as the user types again", async () => {
    renderDoor();

    await userEvent.click(screen.getByRole("button", { name: "ورود" }));
    expect(await screen.findByText("ایمیل را وارد کنید.")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/^ایمیل/), "a");
    expect(screen.queryByText("ایمیل را وارد کنید.")).not.toBeInTheDocument();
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
