import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";

import DoctorPatientsPage from "./DoctorPatientsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aDoctorUser = () =>
  aPharmacistUser({ role: "doctor", permissions: ["doctor.patients.view"] });

const aPatientRow = (overrides = {}) => ({
  patient_id: "11111111-1111-4111-8111-111111111111",
  first_name: "علی",
  last_name: "رضایی",
  connected_at: "2026-02-01T10:00:00Z",
  permissions: ["view_profile"],
  ...overrides,
});

describe("DoctorPatientsPage (OPS-081)", () => {
  it("shows the truthful empty state when no patient is connected", () => {
    hooks.useDoctorPatients.mockReturnValue({
      data: { total: 0, page: 1, limit: 20, patients: [] },
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(<DoctorPatientsPage />, { user: aDoctorUser() });

    expect(
      screen.getByText("هنوز بیماری به شما متصل نشده است"),
    ).toBeInTheDocument();
  });

  it("renders ONLY the server-provided page (no invented columns)", () => {
    hooks.useDoctorPatients.mockReturnValue({
      data: {
        total: 2,
        page: 1,
        limit: 20,
        patients: [
          aPatientRow(),
          aPatientRow({
            patient_id: "22222222-2222-4222-8222-222222222222",
            first_name: "مریم",
            last_name: "کاظمی",
          }),
        ],
      },
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(<DoctorPatientsPage />, { user: aDoctorUser() });

    expect(screen.getByText("علی رضایی")).toBeInTheDocument();
    expect(screen.getByText("مریم کاظمی")).toBeInTheDocument();
    expect(screen.getByText("مجموع: ۲ بیمار")).toBeInTheDocument();
    // no fabricated adherence/last-activity/follow-up headers — those fields
    // do not exist in the data model and are never drawn as UI
    expect(screen.queryByText(/آخرین فعالیت/)).not.toBeInTheDocument();
    expect(screen.queryByText(/پایبندی/)).not.toBeInTheDocument();
  });

  it("navigates to the overview page when a row is clicked", async () => {
    hooks.useDoctorPatients.mockReturnValue({
      data: {
        total: 1,
        page: 1,
        limit: 20,
        patients: [aPatientRow()],
      },
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(
      <Routes>
        <Route path="/doctor/patients" element={<DoctorPatientsPage />} />
        <Route path="/doctor/patients/:id" element={<div>OVERVIEW</div>} />
      </Routes>,
      { user: aDoctorUser(), route: "/doctor/patients" },
    );

    const row = screen.getAllByRole("row")[1]; // header row + 1 data row
    await userEvent.click(within(row).getByText("علی رضایی"));
    expect(await screen.findByText("OVERVIEW")).toBeInTheDocument();
  });

  it("shows the error state with retry (never a fake empty list)", () => {
    hooks.useDoctorPatients.mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
      error: { status: 500 },
    });

    renderWithAuth(<DoctorPatientsPage />, { user: aDoctorUser() });

    expect(screen.getByText("خطا در دریافت فهرست بیماران")).toBeInTheDocument();
    expect(screen.getByText("تلاش دوباره")).toBeInTheDocument();
  });
});
