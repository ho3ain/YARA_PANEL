import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuthProvider, useAuth } from "../context/AuthContext";
import * as authApi from "../api/authApi";

jest.mock("../api/authApi");

function SessionProbe() {
  const { user, loading } = useAuth();

  if (loading) return <p data-testid="loading">loading</p>;
  if (!user) return <p data-testid="anonymous">anonymous</p>;

  return (
    <p data-testid="session">
      {user.email}/{user.role}
    </p>
  );
}

describe("AuthContext (real session flow)", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetAllMocks();
  });

  it("no token → renders anonymous without calling the API", async () => {
    authApi.getMe.mockResolvedValue({ data: {} });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    expect(await screen.findByTestId("anonymous")).toBeInTheDocument();
    expect(authApi.getMe).not.toHaveBeenCalled();
  });

  it("valid token → identity comes from GET /auth/me", async () => {
    localStorage.setItem("access_token", "tok");
    authApi.getMe.mockResolvedValue({
      data: {
        user_id: "u1",
        email: "ph@x.invalid",
        role: "pharmacist",
        onboarding_completed: true,
        preferred_language: "fa",
      },
    });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    expect(await screen.findByTestId("session")).toHaveTextContent(
      "ph@x.invalid/pharmacist",
    );
    expect(authApi.getMe).toHaveBeenCalledTimes(1);
  });

  it("rejected /auth/me → session dropped, tokens cleared, anonymous rendered", async () => {
    localStorage.setItem("access_token", "dead-token");
    localStorage.setItem("refresh_token", "dead-refresh");
    authApi.getMe.mockRejectedValue(new Error("401"));

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    expect(await screen.findByTestId("anonymous")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });

  it("loginUser stores both session tokens; logout removes them and clears identity", async () => {
    localStorage.setItem("access_token", "old");
    localStorage.setItem("refresh_token", "r-old");
    authApi.getMe.mockResolvedValue({
      data: { user_id: "u1", email: "a@b.invalid", role: "pharmacist" },
    });

    function LoginLogoutProbe() {
      const { loginUser, logout, user } = useAuth();
      return (
        <>
          <button onClick={() => loginUser({ access_token: "a1", refresh_token: "r1" })}>
            login
          </button>
          <button onClick={logout}>logout</button>
          <p data-testid="who">{user ? user.email : "none"}</p>
        </>
      );
    }

    render(
      <AuthProvider>
        <LoginLogoutProbe />
      </AuthProvider>,
    );

    expect(await screen.findByText("a@b.invalid")).toBeInTheDocument();

    await userEvent.click(screen.getByText("login"));
    expect(localStorage.getItem("access_token")).toBe("a1");
    expect(localStorage.getItem("refresh_token")).toBe("r1");

    await userEvent.click(screen.getByText("logout"));
    expect(await screen.findByText("none")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });
});
