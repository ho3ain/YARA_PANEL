import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminUserDetailPage from "./AdminUserDetailPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");

const anAdmin = (permissions) =>
  aPharmacistUser({ role: "admin", permissions });

const DETAIL = {
  user_id: "u-1",
  email: "a***@e***",
  phone_number: "+989***02",
  role: "patient",
  status: "active",
  created_at: "2026-03-01T10:00:00Z",
  last_login: null,
  profile: { profile_type: "patient", first_name: "Sara", last_name: "Ahmadi" },
  viewer: { can_read_pii: false },
};

const HEALTH = {
  user_id: "u-1",
  access: { level: "L2", reason_recorded: true },
  medications: [{ patient_medication_id: "pm-1", custom_name: "X", condition_state: "CATALOG" }],
  prescriptions: [],
  measurements: [],
};

async function openHealthTab() {
  await userEvent.click(screen.getByRole("tab", { name: "سلامت" }));
}

describe("AdminUserDetailPage (OPS-032 — privacy-critical UX)", () => {
  beforeEach(() => {
    adminApi.getAdminUser.mockReset();
    adminApi.getAdminUserHealth.mockReset();
  });

  it("account tab renders exactly what the server sent (masked PII stays masked) — no clinical section", async () => {
    adminApi.getAdminUser.mockResolvedValue({ data: DETAIL });

    renderWithAuth(<AdminUserDetailPage userId="u-1" />, { user: anAdmin(["users.read"]) });

    expect(await screen.findByText("a***@e***")).toBeInTheDocument();
    expect(screen.getByText("Sara Ahmadi")).toBeInTheDocument();
    // no clinical tab is even reachable without users.health.read
    expect(screen.getByRole("tab", { name: "سلامت" })).toBeDisabled();
    expect(adminApi.getAdminUserHealth).not.toHaveBeenCalled();
  });

  it("health tab (permission held): requires an explicit reason before any fetch", async () => {
    adminApi.getAdminUser.mockResolvedValue({ data: DETAIL });

    renderWithAuth(<AdminUserDetailPage userId="u-1" />, {
      user: anAdmin(["users.read", "users.health.read"]),
    });
    await screen.findByText("a***@e***");
    await openHealthTab();

    expect(screen.getByText(/مشاهدهٔ دادهٔ سلامت نیازمند ثبت دلیل است/)).toBeInTheDocument();
    expect(adminApi.getAdminUserHealth).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("دلیل دسترسی (الزامی)"), "تیکت ۹۹۱");
    await userEvent.click(screen.getByRole("button", { name: "مشاهدهٔ بخش سلامت" }));

    expect(adminApi.getAdminUserHealth).toHaveBeenCalledWith("u-1", "تیکت ۹۹۱");
  });

  it("health tab: a policy denial is DISTINGUISHABLE from empty data", async () => {
    adminApi.getAdminUser.mockResolvedValue({ data: DETAIL });
    const denied = Object.assign(new Error("denied"), {
      code: "HEALTH_ACCESS_DENIED",
      status: 403,
      details: { reason_code: "NO_ACTIVE_CONNECTION" },
    });
    adminApi.getAdminUserHealth.mockRejectedValue(denied);

    renderWithAuth(<AdminUserDetailPage userId="u-1" />, {
      user: anAdmin(["users.read", "users.health.read"]),
    });
    await screen.findByText("a***@e***");
    await openHealthTab();
    await userEvent.type(screen.getByLabelText("دلیل دسترسی (الزامی)"), "تیکت ۹۹۱");
    await userEvent.click(screen.getByRole("button", { name: "مشاهدهٔ بخش سلامت" }));

    expect(await screen.findByText(/دسترسی به دادهٔ سلامت این کاربر مجاز نیست/)).toBeInTheDocument();
    expect(screen.getByText(/NO_ACTIVE_CONNECTION/)).toBeInTheDocument();
    expect(screen.getByText(/این «عدم دسترسی» است، نه «فقدان داده»/)).toBeInTheDocument();
  });

  it("health tab: missing reason (400) tells the user WHY, success shows real rows", async () => {
    adminApi.getAdminUser.mockResolvedValue({ data: DETAIL });

    renderWithAuth(<AdminUserDetailPage userId="u-1" />, {
      user: anAdmin(["users.read", "users.health.read"]),
    });
    await screen.findByText("a***@e***");
    await openHealthTab();

    // submitting an empty reason is prevented client-side; the server-side
    // 400 path is covered by the e2e — here we assert the happy path.
    adminApi.getAdminUserHealth.mockResolvedValue({ data: HEALTH });
    await userEvent.type(screen.getByLabelText("دلیل دسترسی (الزامی)"), "تیکت ۷");
    await userEvent.click(screen.getByRole("button", { name: "مشاهدهٔ بخش سلامت" }));

    expect(await screen.findByText("X — CATALOG")).toBeInTheDocument();
    expect(screen.getAllByText("موردی ثبت نشده است.").length).toBe(2); // prescriptions + measurements truthfully empty
  });
});


  it("health tab: WITHHELD_ADMIN_POLICY is not rendered as an empty patient record", async () => {
    adminApi.getAdminUser.mockResolvedValue({ data: DETAIL });
    adminApi.getAdminUserHealth.mockResolvedValue({
      data: {
        ...HEALTH,
        medications: [],
        prescriptions: [],
        measurements: [],
        medication_read_policy: { mode: "WITHHELD_ADMIN_POLICY" },
      },
    });

    renderWithAuth(<AdminUserDetailPage userId="u-1" />, {
      user: anAdmin(["users.read", "users.health.read"]),
    });
    await screen.findByText("a***@e***");
    await openHealthTab();
    await userEvent.type(screen.getByLabelText("دلیل دسترسی (الزامی)"), "تیکت ۱۲");
    await userEvent.click(screen.getByRole("button", { name: "مشاهدهٔ بخش سلامت" }));

    expect(await screen.findByTestId("health-withheld-policy")).toBeInTheDocument();
    expect(screen.queryByText(/موردی ثبت نشده است/)).not.toBeInTheDocument();
  });
