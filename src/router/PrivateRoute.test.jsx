import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./PrivateRoute";
import { renderWithAuth, aPharmacistUser } from "../testUtils/renderWithAuth";

function Probe() {
  return <p data-testid="protected">inside</p>;
}

describe("ProtectedRoute (route guard)", () => {
  it("unauthenticated → redirected to /login (never renders children)", () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<p data-testid="login">login</p>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Probe />
            </ProtectedRoute>
          }
        />
      </Routes>,
      { user: null, loading: false, route: "/dashboard" },
    );

    expect(screen.getByTestId("login")).toBeInTheDocument();
    expect(screen.queryByTestId("protected")).not.toBeInTheDocument();
  });

  it("session still loading → renders nothing (no redirect, no leak)", () => {
    const { container } = renderWithAuth(
      <Routes>
        <Route path="/login" element={<p data-testid="login">login</p>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Probe />
            </ProtectedRoute>
          }
        />
      </Routes>,
      { user: null, loading: true, route: "/dashboard" },
    );

    expect(screen.queryByTestId("login")).not.toBeInTheDocument();
    expect(screen.queryByTestId("protected")).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it("authenticated user → children rendered", () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<p data-testid="login">login</p>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Probe />
            </ProtectedRoute>
          }
        />
      </Routes>,
      { user: aPharmacistUser(), loading: false, route: "/dashboard" },
    );

    expect(screen.getByTestId("protected")).toBeInTheDocument();
    expect(screen.queryByTestId("login")).not.toBeInTheDocument();
  });
});
