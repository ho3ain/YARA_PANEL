import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import WorkspaceSwitcher from "./WorkspaceSwitcher";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import { clearSessionCache } from "../../app/queryClient";

jest.mock("../../app/queryClient", () => ({
  clearSessionCache: jest.fn(),
}));

async function openMenu() {
  const combo = screen.getByRole("combobox", { name: "فضای کاری" });
  await userEvent.click(combo);
  return combo;
}

describe("WorkspaceSwitcher (only allowed workspaces)", () => {
  beforeEach(() => clearSessionCache.mockClear());

  it("a pharmacist sees exactly the pharmacy workspace", async () => {
    renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser(),
      route: "/pharmacy",
    });

    await openMenu();
    const pharmacyOption = await screen.findByRole("option", { name: "داروخانه" });
    expect(pharmacyOption).toHaveAttribute("aria-selected", "true");
    expect(
      screen.queryByRole("option", { name: "مدیریت پلتفرم" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "پزشک" })).not.toBeInTheDocument();
  });

  it("roles with no workspace (patient) render nothing", () => {
    const { container } = renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({ role: "patient" }),
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("an admin sees only the admin workspace", async () => {
    renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({ role: "admin" }),
      route: "/admin",
    });

    await openMenu();
    const adminOption = await screen.findByRole("option", { name: "مدیریت پلتفرم" });
    expect(adminOption).toHaveAttribute("aria-selected", "true");
    expect(
      screen.queryByRole("option", { name: "پشتیبانی" }),
    ).not.toBeInTheDocument();
  });

  // SUPER-ADMIN FOUNDATION §3/§14 — the switcher list is SERVER-owned and a
  // switch leaves no stale workspace data behind (cache cleared, no logout).
  it("a super_admin sees the four workspaces the SERVER listed in /auth/me", async () => {
    renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({
        role: "super_admin",
        workspaces: ["admin", "support", "pharmacy", "doctor"],
      }),
      route: "/admin",
    });

    await openMenu();
    for (const label of ["مدیریت پلتفرم", "پشتیبانی", "داروخانه", "پزشک"]) {
      expect(await screen.findByRole("option", { name: label })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("option")).toHaveLength(4);
  });

  it("renders ONLY what the server listed — a shorter server list wins over the role", async () => {
    renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({ role: "super_admin", workspaces: ["admin"] }),
      route: "/admin",
    });

    await openMenu();
    expect(await screen.findByRole("option", { name: "مدیریت پلتفرم" })).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("switching workspace clears the query cache (no stale cross-workspace data) and does not log out", async () => {
    const { mockAuth } = renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({
        role: "super_admin",
        workspaces: ["admin", "support", "pharmacy", "doctor"],
      }),
      route: "/admin",
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("option", { name: "پشتیبانی" }));

    expect(clearSessionCache).toHaveBeenCalledTimes(1);
    expect(mockAuth.logout).not.toHaveBeenCalled();
  });

  it("selecting the CURRENT workspace is a no-op (no cache wipe, no navigation churn)", async () => {
    renderWithAuth(<WorkspaceSwitcher />, {
      user: aPharmacistUser({
        role: "super_admin",
        workspaces: ["admin", "support", "pharmacy", "doctor"],
      }),
      route: "/admin",
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("option", { name: "مدیریت پلتفرم" }));

    expect(clearSessionCache).not.toHaveBeenCalled();
  });
});
