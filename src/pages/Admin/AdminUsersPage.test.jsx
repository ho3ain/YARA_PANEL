import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminUsersPage from "./AdminUsersPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");

const anAdmin = () => aPharmacistUser({ role: "admin" });

const PAGE = {
  total: 42,
  page: 1,
  limit: 10,
  users: [
    {
      user_id: "u-1",
      email: "a***@e***", // masked by the SERVER
      phone_number: "+989***01",
      role: "patient",
      status: "active",
      created_at: "2026-03-01T10:00:00Z",
    },
    {
      user_id: "u-2",
      email: "staff@yara.health", // unmasked for pii.read holders
      phone_number: "+989140000405",
      role: "doctor",
      status: "suspended",
      created_at: "2026-03-02T10:00:00Z",
    },
  ],
};

describe("AdminUsersPage (OPS-031 — server-driven PII masking)", () => {
  it("renders the server rows verbatim — masked values stay masked, unmasked stay unmasked", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(await screen.findByText("a***@e***")).toBeInTheDocument();
    expect(screen.getByText("staff@yara.health")).toBeInTheDocument();
    // The real total drives the pagination caption (MUI composes its own text).
    const paginationText = document.body.textContent ?? "";
    expect(paginationText).toContain("42");
  });

  it("shows the truthful empty state when no row matches", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: { total: 0, page: 1, limit: 10, users: [] } });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(await screen.findByText("کاربری با این معیارها یافت نشد.")).toBeInTheDocument();
  });

  it("shows a truthful error with retry — never fake rows", async () => {
    adminApi.listAdminUsers.mockRejectedValue(new Error("boom"));

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دریافت فهرست کاربران ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();

    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("a***@e***")).toBeInTheDocument();
  });

  it("sends 1-based pagination and filter params to the real endpoint", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await userEvent.type(screen.getByLabelText("جست‌وجو (ایمیل یا شماره)"), "ops031");
    await userEvent.click(screen.getByRole("button", { name: "جست‌وجو" }));

    expect(adminApi.listAdminUsers).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, limit: 10, q: "ops031" }),
    );
  });
});
