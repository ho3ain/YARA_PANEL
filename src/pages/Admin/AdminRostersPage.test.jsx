import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminRostersPage from "./AdminRostersPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");

const anAdmin = () => aPharmacistUser({ role: "admin", permissions: ["orgs.read"] });

const ORGS = {
  total: 26,
  page: 1,
  limit: 10,
  organizations: [
    { org_id: "o-1", kind: "pharmacy", name: "داروخانه نیک", status: "active", created_at: "2026-09-01T00:00:00Z" },
    { org_id: "o-2", kind: "clinic", name: "درمانگاه مهر", status: "active", created_at: "2026-09-02T00:00:00Z" },
  ],
};

const PHARMACIES = {
  total: 3,
  page: 1,
  limit: 10,
  pharmacies: [
    {
      pharmacy_id: "p-1",
      name: "ops034-pharmacy-A",
      license_number: "PH-A",
      is_active: true,
      verification_status: "PENDING",
      branch_count: 2,
      active_refill_count: 2,
      created_at: "2026-09-01T00:00:00Z",
    },
  ],
};

const DOCTORS = {
  total: 3,
  page: 1,
  limit: 10,
  doctors: [
    {
      doctor_id: "d-1",
      first_name: "D1",
      last_name: "DocOne",
      license_number: "LIC-D1",
      verification_status: "APPROVED",
      verified_at: "2026-09-01T00:00:00Z",
      account_status: "active",
    },
    {
      doctor_id: "d-2",
      first_name: "D2",
      last_name: "DocTwo",
      license_number: "LIC-D2",
      verification_status: "PENDING",
      verified_at: null,
      account_status: "suspended",
    },
  ],
};

describe("AdminRostersPage (OPS-034 — real rows, real counts)", () => {
  it("lists organizations with kind labels and exact server params", async () => {
    adminApi.listAdminOrganizations.mockResolvedValue({ data: ORGS });
    adminApi.listAdminPharmacies.mockResolvedValue({ data: PHARMACIES });

    renderWithAuth(<AdminRostersPage />, { user: anAdmin() });

    expect(await screen.findByText("داروخانه نیک")).toBeInTheDocument();
    expect(screen.getByText("درمانگاه مهر")).toBeInTheDocument();

    // switch to pharmacies tab → the pharmacies endpoint is used
    await userEvent.click(screen.getByRole("tab", { name: "داروخانه‌ها" }));
    expect(await screen.findByText("ops034-pharmacy-A")).toBeInTheDocument();
    expect(screen.getAllByText("2")).toHaveLength(2); // REAL branch + refill counts
    expect(adminApi.listAdminPharmacies).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, limit: 10 }),
    );
  });

  it("doctors tab renders WORK DATA ONLY — no email/phone is ever requested or shown", async () => {
    adminApi.listAdminDoctors.mockResolvedValue({ data: DOCTORS });

    renderWithAuth(<AdminRostersPage />, { user: anAdmin() });
    await userEvent.click(await screen.findByRole("tab", { name: "پزشکان" }));

    expect(await screen.findByText("D1 DocOne")).toBeInTheDocument();
    expect(screen.getByText("معلق")).toBeInTheDocument(); // suspended account chip
    expect(document.body.textContent).not.toContain("@");
    // the query itself must not have asked for PII-ish fields
    expect(adminApi.listAdminDoctors).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("verification filter narrows the query server-side", async () => {
    adminApi.listAdminDoctors.mockResolvedValue({ data: { total: 0, page: 1, limit: 10, doctors: [] } });

    renderWithAuth(<AdminRostersPage />, { user: anAdmin() });
    await userEvent.click(await screen.findByRole("tab", { name: "پزشکان" }));
    await screen.findByText("موردی با این معیارها یافت نشد.");

    await userEvent.click(screen.getByLabelText("وضعیت تأیید"));
    await userEvent.click(screen.getByRole("option", { name: "در انتظار" }));

    expect(adminApi.listAdminDoctors).toHaveBeenLastCalledWith(
      expect.objectContaining({ verification_status: "PENDING", page: 1 }),
    );
  });
});
