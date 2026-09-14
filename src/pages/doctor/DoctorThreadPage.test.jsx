import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";

import DoctorThreadPage from "./DoctorThreadPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aDoctorUser = () =>
  aPharmacistUser({
    role: "doctor",
    permissions: ["doctor.conversation.read", "doctor.conversation.send"],
  });

const renderThread = (id = "33333333-3333-4333-8333-333333333333") =>
  renderWithAuth(
    <Routes>
      <Route path="/doctor/messages/:conversationId" element={<DoctorThreadPage />} />
    </Routes>,
    { user: aDoctorUser(), route: `/doctor/messages/${id}` },
  );

describe("DoctorThreadPage (OPS-082)", () => {
  it("renders messages oldest-first with truthful author labels", () => {
    hooks.useTicketMessages.mockReturnValue({
      data: {
        items: [
          {
            message_id: "m-2",
            content: "پاسخ بیمار",
            author_role: "CUSTOMER",
            sent_at: "2026-09-01T11:00:00Z",
          },
          {
            message_id: "m-1",
            content: "پیام پزشک",
            author_role: "DOCTOR",
            sent_at: "2026-09-01T10:00:00Z",
          },
        ],
        next_before_seq: 1,
        has_more: false,
      },
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useSendTicketMessage.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    renderThread();

    const doctorBubble = screen.getByText("پیام پزشک");
    const patientBubble = screen.getByText("پاسخ بیمار");
    // oldest-first order
    expect(
      doctorBubble.compareDocumentPosition(patientBubble) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // the doctor-side caption («شما · …») — distinct from the input label «پیام شما»
    expect(
      screen.getByText(/شما ·/, { selector: "span" }),
    ).toBeInTheDocument();
  });

  it("sends with visibility CUSTOMER and an Idempotency-Key (never without)", async () => {
    const sendMutate = jest.fn();
    hooks.useTicketMessages.mockReturnValue({
      data: { items: [], next_before_seq: null, has_more: false },
      isPending: false,
      isError: false,
      error: null,
    });
    hooks.useSendTicketMessage.mockReturnValue({
      mutate: sendMutate,
      isPending: false,
      isError: false,
      error: null,
    });

    renderThread();

    await userEvent.type(screen.getByLabelText("پیام شما"), "سلام");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));

    await waitFor(() => expect(sendMutate).toHaveBeenCalledTimes(1));
    const call = sendMutate.mock.calls[0][0];
    expect(call.content).toBe("سلام");
    expect(call.visibility).toBe("CUSTOMER"); // a doctor NEVER sends INTERNAL
    expect(call.idempotencyKey).toBeTruthy();
  });

  it("404 → truthful «thread not accessible» state", () => {
    hooks.useTicketMessages.mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
      error: { status: 404 },
    });
    hooks.useSendTicketMessage.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    renderThread();

    expect(screen.getByText("این گفتگو در دسترس شما نیست")).toBeInTheDocument();
    expect(
      screen.getByText(/فقط برای طرفین آن/),
    ).toBeInTheDocument();
  });

  it("shows a spinner while loading", () => {
    hooks.useTicketMessages.mockReturnValue({
      data: null,
      isPending: true,
      isError: false,
      error: null,
    });
    hooks.useSendTicketMessage.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    renderThread();

    expect(screen.getByLabelText("در حال دریافت پیام‌ها")).toBeInTheDocument();
  });
});
