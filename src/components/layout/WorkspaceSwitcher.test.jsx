import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import WorkspaceSwitcher from "./WorkspaceSwitcher";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

async function openMenu() {
  const combo = screen.getByRole("combobox", { name: "فضای کاری" });
  await userEvent.click(combo);
  return combo;
}

describe("WorkspaceSwitcher (only allowed workspaces)", () => {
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
});
