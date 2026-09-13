import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";

import DoctorPatientOverviewPage from "./DoctorPatientOverviewPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aDoctorUser = () =>
  aPharmacistUser({ role: "doctor", permissions: ["doctor.patients.view"] });

const renderOverview = (id = "11111111-1111-4111-8111-111111111111") =>
  renderWithAuth(
    <Routes>
      <Route path="/doctor/patients/:id" element={<DoctorPatientOverviewPage />} />
    </Routes>,
    { user: aDoctorUser(), route: `/doctor/patients/${id}` },
  );

describe("DoctorPatientOverviewPage (OPS-081)", () => {
  it("renders the minimum projection: identity, relationship, plan total", () => {
    hooks.useDoctorPatientOverview.mockReturnValue({
      data: {
        patient: {
          patient_id: "11111111-1111-4111-8111-111111111111",
          first_name: "علی",
          last_name: "رضایی",
          patient_since: "2025-11-01T00:00:00Z",
        },
        relationship: {
          type: "doctor",
          status: "active",
          connected_at: "2026-02-01T10:00:00Z",
          permissions: ["view_profile"],
        },
        care_summary: { medication_plans: { total: 3 } },
      },
      isPending: false,
      isError: false,
      error: null,
    });

    renderOverview();

    expect(screen.getByText("علی رضایی")).toBeInTheDocument();
    expect(screen.getByText("ارتباط فعال")).toBeInTheDocument();
    expect(screen.getByText(/۳ برنامه دارویی ثبت‌شده/)).toBeInTheDocument();
    // NEVER renders L2+ or non-existent domains
    expect(screen.queryByText(/فشار خون/)).not.toBeInTheDocument();
    expect(screen.queryByText(/آزمایش/)).not.toBeInTheDocument();
  });

  it("403 → the identical non-disclosing «not connected» message", () => {
    hooks.useDoctorPatientOverview.mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
      error: { status: 403 },
    });

    renderOverview();

    expect(
      screen.getByText("این بیمار در فهرست بیماران شما نیست"),
    ).toBeInTheDocument();
    expect(screen.getByText("بازگشت به بیماران من")).toBeInTheDocument();
  });

  it("shows a spinner while loading", () => {
    hooks.useDoctorPatientOverview.mockReturnValue({
      data: null,
      isPending: true,
      isError: false,
      error: null,
    });

    renderOverview();

    expect(screen.getByLabelText("در حال دریافت پرونده بیمار")).toBeInTheDocument();
  });
});
