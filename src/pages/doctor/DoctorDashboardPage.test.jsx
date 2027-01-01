import { screen } from "@testing-library/react";

import DoctorDashboardPage from "./DoctorDashboardPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const doctor = aPharmacistUser({
  email: "doctor@example.com",
  role: "doctor",
  permissions: ["doctor.profile.manage", "doctor.patients.view"],
});

describe("DoctorDashboardPage", () => {
  beforeEach(() => jest.resetAllMocks());

  it("shows only the verified identity, real profile and real workspace links", async () => {
    hooks.useDoctorProfile.mockReturnValue({
      data: {
        first_name: "سارا",
        last_name: "احمدی",
        license_number: "MD-12345",
        verification_status: "APPROVED",
      },
      isPending: false,
      isError: false,
    });

    renderWithAuth(<DoctorDashboardPage />, { user: doctor });

    expect(await screen.findByText("کاربر: doctor@example.com")).toBeInTheDocument();
    expect(screen.getByText("سارا احمدی")).toBeInTheDocument();
    expect(screen.getByText("شماره پروانه: MD-12345")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "مشاهده/ویرایش پروفایل" })).toHaveAttribute(
      "href",
      "/doctor/profile",
    );
    expect(screen.getByRole("link", { name: "بیماران من" })).toHaveAttribute(
      "href",
      "/doctor/patients",
    );
    expect(screen.getByRole("link", { name: "گفتگوها" })).toHaveAttribute(
      "href",
      "/doctor/messages",
    );
  });

  it("does not invent profile data or counters when the profile request fails", () => {
    hooks.useDoctorProfile.mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
    });

    renderWithAuth(<DoctorDashboardPage />, { user: doctor });

    expect(screen.getByText(/دریافت پروفایل ناموفق بود/)).toBeInTheDocument();
    expect(screen.queryByText(/شماره پروانه:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/نوبت|بیمار جدید|درآمد/)).not.toBeInTheDocument();
  });
});
