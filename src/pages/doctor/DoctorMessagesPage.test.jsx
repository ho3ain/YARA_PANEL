import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";

import DoctorMessagesPage from "./DoctorMessagesPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aDoctorUser = () =>
  aPharmacistUser({
    role: "doctor",
    permissions: [
      "doctor.patients.view",
      "doctor.conversation.read",
      "doctor.conversation.send",
    ],
  });

describe("DoctorMessagesPage (OPS-082)", () => {
  it("empty state: no threads yet — truthful, no fake rows", () => {
    hooks.useDoctorThreads.mockReturnValue({
      data: { total: 0, page: 1, limit: 20, items: [] },
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useDoctorPatients.mockReturnValue({
      data: { total: 0, page: 1, limit: 100, patients: [] },
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useOpenDoctorThread.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(<DoctorMessagesPage />, { user: aDoctorUser() });

    expect(screen.getByText("هنوز گفتگویی ندارید")).toBeInTheDocument();
    expect(
      screen.getByText("هنوز بیماری به شما متصل نیست."),
    ).toBeInTheDocument();
  });

  it("lists ONLY the server-provided threads and opens via the idempotent route", async () => {
    hooks.useDoctorThreads.mockReturnValue({
      data: {
        total: 1,
        page: 1,
        limit: 20,
        items: [
          {
            conversation_id: "33333333-3333-4333-8333-333333333333",
            subject: "گفتگوی مراقبت",
            status: "OPEN",
            updated_at: "2026-09-01T10:00:00Z",
          },
        ],
      },
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useDoctorPatients.mockReturnValue({
      data: {
        total: 1,
        page: 1,
        limit: 100,
        patients: [
          {
            patient_id: "11111111-1111-4111-8111-111111111111",
            first_name: "علی",
            last_name: "رضایی",
            connected_at: "2026-02-01T10:00:00Z",
            permissions: [],
          },
        ],
      },
      isPending: false,
      isError: false,
      error: null,
    });
    const openMutate = jest.fn();
    hooks.useOpenDoctorThread.mockReturnValue({
      mutate: openMutate,
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(
      <Routes>
        <Route path="/doctor/messages" element={<DoctorMessagesPage />} />
        <Route path="/doctor/messages/:id" element={<div>THREAD</div>} />
      </Routes>,
      { user: aDoctorUser(), route: "/doctor/messages" },
    );

    expect(screen.getByText("گفتگوی مراقبت")).toBeInTheDocument();

    // MUI Select: open the dropdown, then pick the patient option
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "علی رضایی" }));
    await userEvent.click(screen.getByRole("button", { name: "ایجاد گفتگو" }));

    await waitFor(() => expect(openMutate).toHaveBeenCalledTimes(1));
    const call = openMutate.mock.calls[0][0];
    expect(call.payload).toEqual({
      patient_id: "11111111-1111-4111-8111-111111111111",
    });
    // an Idempotency-Key is ALWAYS generated (OPS-047 contract)
    expect(call.idempotencyKey).toBeTruthy();
  });

  it("shows the error state (never a fake empty list)", () => {
    hooks.useDoctorThreads.mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
      error: { status: 500 },
    });
    hooks.useDoctorPatients.mockReturnValue({
      data: null,
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useOpenDoctorThread.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    renderWithAuth(<DoctorMessagesPage />, { user: aDoctorUser() });

    expect(screen.getByText("خطا در دریافت گفتگوها")).toBeInTheDocument();
  });
});
