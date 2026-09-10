import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";

import { RequireAuth, RequireRole, RequirePermission } from "./guards";
import { renderWithAuth, aPharmacistUser } from "../testUtils/renderWithAuth";

function Probe({ id }) {
  return <p data-testid={id}>inside</p>;
}

describe("Route guards (direct-navigation security UX)", () => {
  it("unauthenticated → /login (children never rendered)", () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<p data-testid="login">login</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/pharmacy" element={<Probe id="in" />} />
        </Route>
      </Routes>,
      { user: null, loading: false, route: "/pharmacy" },
    );

    expect(screen.getByTestId("login")).toBeInTheDocument();
    expect(screen.queryByTestId("in")).not.toBeInTheDocument();
  });

  it("wrong role on a guarded segment → 403 screen (direct URL access denied)", () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin"
          element={
            <RequireRole roles={["admin"]}>
              <Probe id="admin" />
            </RequireRole>
          }
        />
      </Routes>,
      { user: aPharmacistUser(), route: "/admin" },
    );

    expect(screen.getByText("۴۰۳")).toBeInTheDocument();
    expect(screen.queryByTestId("admin")).not.toBeInTheDocument();
  });

  it("missing permission on a guarded segment → 403 (ALL-required, fail-closed)", () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/users"
          element={
            <RequirePermission codes={["users.manage"]}>
              <Probe id="users" />
            </RequirePermission>
          }
        />
      </Routes>,
      {
        user: aPharmacistUser({ role: "admin", permissions: ["org.verify"] }),
        route: "/admin/users",
      },
    );

    expect(screen.getByText(/برای این بخش مجوز کافی ندارید/)).toBeInTheDocument();
    expect(screen.queryByTestId("users")).not.toBeInTheDocument();
  });

  it("granted permission → children render (same codes the backend enforces)", () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/users"
          element={
            <RequirePermission codes={["users.manage"]}>
              <Probe id="users" />
            </RequirePermission>
          }
        />
      </Routes>,
      {
        user: aPharmacistUser({ role: "admin", permissions: ["users.manage", "org.verify"] }),
        route: "/admin/users",
      },
    );

    expect(screen.getByTestId("users")).toBeInTheDocument();
  });

  it("NO permissions at all (e.g. /auth/me returned []) → nothing is permitted", () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/users"
          element={
            <RequirePermission codes={[]}>
              <Probe id="users" />
            </RequirePermission>
          }
        />
      </Routes>,
      { user: aPharmacistUser({ role: "admin", permissions: [] }), route: "/admin/users" },
    );

    expect(screen.getByText(/برای این بخش مجوز کافی ندارید/)).toBeInTheDocument();
  });
});
