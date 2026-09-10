import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";

import Topbar from "./Topbar";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

describe("Topbar (shell primitive)", () => {
  it("renders no fabricated unread badge count", () => {
    renderWithAuth(<Topbar />, { user: aPharmacistUser() });

    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("logout clears the session and returns to /login", async () => {
    const logout = jest.fn();

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<p data-testid="login">login</p>} />
        <Route
          path="/dashboard"
          element={
            <>
              <Topbar />
              <p data-testid="page">dashboard</p>
            </>
          }
        />
      </Routes>,
      { user: aPharmacistUser(), logout, route: "/dashboard" },
    );

    await userEvent.click(screen.getByRole("button", { name: "خروج از حساب" }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("login")).toBeInTheDocument();
    expect(screen.queryByTestId("page")).not.toBeInTheDocument();
  });
});
