import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";

import OperationsShell from "../layouts/OperationsShell";
import { RequireRole } from "./guards";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../testUtils/renderWithAuth";
import { WORKSPACES } from "../auth/access";

import * as notificationApi from "../api/notificationApi";

jest.mock("../api/notificationApi");

beforeEach(() => {
  notificationApi.getUnreadCount.mockResolvedValue({ data: { count: 0 } });
});

function AppWithWorkspaces() {
  return (
    <Routes>
      <Route element={<OperationsShell />}>
        {WORKSPACES.map((w) => (
          <Route
            key={w.key}
            path={w.path}
            element={
              <RequireRole roles={w.roles}>
                <p data-testid={`${w.key}-content`}>{w.label}</p>
              </RequireRole>
            }
          />
        ))}
        <Route path="*" element={<p data-testid="notfound">404</p>} />
      </Route>
    </Routes>
  );
}

describe("Route-access matrix (role × workspace)", () => {
  it.each`
    role            | workspace
    ${"admin"}      | ${"admin"}
    ${"support"}    | ${"support"}
    ${"pharmacist"} | ${"pharmacy"}
    ${"doctor"}     | ${"doctor"}
  `("$role → /$workspace is ALLOWED", ({ role, workspace }) => {
    renderWithAuth(<AppWithWorkspaces />, {
      user: aPharmacistUser({ role }),
      route: `/${workspace}`,
    });

    expect(screen.getByTestId(`${workspace}-content`)).toBeInTheDocument();
  });

  it.each`
    role            | workspace
    ${"pharmacist"} | ${"admin"}
    ${"support"}    | ${"admin"}
    ${"doctor"}     | ${"pharmacy"}
    ${"pharmacist"} | ${"doctor"}
    ${"patient"}    | ${"pharmacy"}
    ${"caregiver"}  | ${"support"}
  `("$role → /$workspace is DENIED with 403", ({ role, workspace }) => {
    renderWithAuth(<AppWithWorkspaces />, {
      user: aPharmacistUser({ role }),
      route: `/${workspace}`,
    });

    expect(
      screen.getByText(/این فضای کاری برای نقش شما باز نیست/),
    ).toBeInTheDocument();
  });
});
