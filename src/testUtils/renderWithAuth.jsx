import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { AuthContext } from "../context/AuthContext";

/**
 * Renders UI inside the REAL AuthContext shape (the same fields the provider
 * publishes: user / loading / loginUser / logout / loadUser) and a MemoryRouter.
 *
 * This is a state seam for tests, NOT an authorization bypass: `user` mirrors
 * exactly what GET /auth/me returns (server-verified identity), so components
 * under test see the same input the real provider would hand them after a
 * real session. No helper fakes a successful login — the auth flow itself is
 * tested against the mocked API boundary in AuthContext.test.jsx.
 */
export function renderWithAuth(
  ui,
  {
    user = null,
    loading = false,
    route = "/",
    loginUser = jest.fn(),
    logout = jest.fn(),
    loadUser = jest.fn(),
    ...renderOptions
  } = {},
) {
  const mockAuth = { user, loading, loginUser, logout, loadUser };

  function Wrapper({ children }) {
    return (
      <MemoryRouter initialEntries={[route]}>
        <AuthContext.Provider value={mockAuth}>{children}</AuthContext.Provider>
      </MemoryRouter>
    );
  }

  return { ...render(ui, { wrapper: Wrapper, ...renderOptions }), mockAuth };
}

/** A user object with the exact shape GET /auth/me returns. */
export const aPharmacistUser = (overrides = {}) => ({
  user_id: "11111111-1111-1111-1111-111111111111",
  email: "pharmacist@e2e.invalid",
  role: "pharmacist",
  onboarding_completed: true,
  preferred_language: "fa",
  ...overrides,
});
