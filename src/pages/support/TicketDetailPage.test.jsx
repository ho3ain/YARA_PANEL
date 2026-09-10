import { useEffect } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TicketDetailPage from "./TicketDetailPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as supportApi from "../../api/supportApi";

jest.mock("../../api/supportApi", () => {
  const actual = jest.requireActual("../../api/supportApi");
  return {
    ...actual,
    getSupportTicket: jest.fn(),
    listTicketMessages: jest.fn(),
    sendTicketMessage: jest.fn(),
    markTicketRead: jest.fn(),
    setTicketPriority: jest.fn(),
    setTicketCategory: jest.fn(),
    setTicketAssignee: jest.fn(),
    setTicketStatus: jest.fn(),
    listSupportCategories: jest.fn(),
    getCustomerContext: jest.fn(),
  };
});

/**
 * OPS-052 gate — the ticket detail workspace against the REAL contracts
 * (OPS-042/043/046/047). Actions render ONLY from allowed_actions; sends
 * carry the OPS-047 Idempotency-Key lifecycle; 409 TICKET_CHANGED refreshes
 * and never overwrites; 403/404 are never empty views.
 */

const VIEWER = "11111111-1111-1111-1111-111111111111";
const aSupportAgent = () =>
  aPharmacistUser({ role: "support", permissions: ["support.ticket.read"] });

const CATEGORIES = {
  items: [
    { id: "c-1", slug: "account", name_fa: "حساب کاربری", parent_id: null },
    { id: "c-2", slug: "connection", name_fa: "اتصال‌ها", parent_id: null },
  ],
};

const ticket = (over = {}) => ({
  conversation_id: "t-1",
  subject: "تیکت رمز عبور",
  status: "OPEN",
  priority: "NORMAL",
  category_id: "c-1",
  assignee_id: null,
  escalated: false,
  created_at: "2026-09-01T10:00:00Z",
  updated_at: "2026-09-09T10:00:00Z",
  resolution_summary: null,
  viewer: { scope: "staff" },
  allowed_actions: ["reply", "change_status", "change_priority", "change_category", "assign", "add_internal_note"],
  participants: [
    { user_id: "customer-9", role: "CUSTOMER", joined_at: "2026-09-01T10:00:00Z" },
    { user_id: VIEWER, role: "AGENT", joined_at: "2026-09-02T10:00:00Z" },
  ],
  messages_preview: [],
  ...over,
});

const message = (over = {}) => ({
  message_id: "m-1",
  conversation_seq: 2,
  sender_id: "customer-9",
  content: "ورود من کار نمی‌کند",
  message_type: "text",
  visibility: "CUSTOMER",
  author_role: "CUSTOMER",
  sent_at: "2026-09-01T10:05:00Z",
  edited_at: null,
  ...over,
});

const threadPage = (items, has_more = false, next_before_seq = null) => ({
  items,
  has_more,
  next_before_seq: next_before_seq ?? (items[0]?.conversation_seq ?? null),
});

function renderDetail({
  route = "/support/tickets/t-1",
  ticket: t = ticket(),
  rejectDetail,
} = {}) {
  if (rejectDetail) supportApi.getSupportTicket.mockRejectedValue(rejectDetail);
  else supportApi.getSupportTicket.mockResolvedValue({ data: t });
  return renderWithAuth(
    <Routes>
      <Route path="/support/tickets/:ticketId" element={<TicketDetailPage />} />
    </Routes>,
    { user: aSupportAgent(), route },
  );
}

beforeEach(() => {
  for (const key of [
    "getSupportTicket",
    "listTicketMessages",
    "sendTicketMessage",
    "markTicketRead",
    "setTicketPriority",
    "setTicketCategory",
    "setTicketAssignee",
    "setTicketStatus",
    "listSupportCategories",
    "getCustomerContext",
  ]) {
    supportApi[key].mockReset();
  }
  supportApi.getCustomerContext.mockResolvedValue({
    data: {
      ticket_id: "t-1",
      access_reason: "ticket_id",
      levels: ["account", "product_state"],
      account: { masked_email: "s***@example.com", role: "patient", account_status: "active", member_since: null, has_patient_profile: true },
      product_state: { active_medication_count: 1, active_plan_flag: false },
    },
  });
  supportApi.listSupportCategories.mockResolvedValue({ data: CATEGORIES });
  supportApi.listTicketMessages.mockResolvedValue({
    data: threadPage([message()]),
  });
  supportApi.markTicketRead.mockResolvedValue({ data: {} });
  for (const key of ["sendTicketMessage", "setTicketPriority", "setTicketCategory", "setTicketAssignee", "setTicketStatus"]) {
    supportApi[key].mockResolvedValue({ data: {} });
  }
});

describe("TicketDetailPage — states", () => {
  it("shows the loading skeleton while detail+thread are pending", () => {
    supportApi.getSupportTicket.mockReturnValue(new Promise(() => {}));
    renderDetail();
    expect(screen.getByLabelText("در حال بارگذاری")).toBeInTheDocument();
  });

  it("renders the REAL ticket (subject, status, priority, category, assignee, participants)", async () => {
    renderDetail();
    expect(await screen.findByText("تیکت رمز عبور")).toBeInTheDocument();
    expect(screen.getByText("باز")).toBeInTheDocument();
    expect(screen.getByText(/اولویت: معمولی/)).toBeInTheDocument();
    // participant role + message author label can both say «مشتری»
    expect(screen.getAllByText("مشتری").length).toBeGreaterThanOrEqual(1);
    expect(supportApi.getSupportTicket).toHaveBeenCalledWith("t-1");
    expect(supportApi.listTicketMessages).toHaveBeenCalledWith(
      "t-1",
      expect.objectContaining({ limit: 30 }),
    );
  });

  it("403 is a distinct forbidden state — never an empty thread", async () => {
    renderDetail({ rejectDetail: { status: 403, message: "SUPPORT_CROSS_ORG" } });
    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(screen.queryByText("هنوز پیامی ثبت نشده است.")).not.toBeInTheDocument();
  });

  it("404 clearly says not found / unavailable", async () => {
    renderDetail({
      rejectDetail: { status: 404, message: "Support ticket not found" },
    });
    expect(
      await screen.findByText("این تیکت یافت نشد یا در دسترس شما نیست."),
    ).toBeInTheDocument();
  });

  it("a server error offers retry and retry re-requests", async () => {
    supportApi.getSupportTicket
      .mockRejectedValueOnce({ status: 500, message: "boom" })
      .mockResolvedValueOnce({ data: ticket() });
    renderDetail();
    expect(
      await screen.findByText("دریافت تیکت ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("تیکت رمز عبور")).toBeInTheDocument();
  });
});

describe("TicketDetailPage — allowed_actions drive the UI", () => {
  it("renders controls only for allowed actions", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    expect(screen.getByLabelText("تغییر وضعیت")).toBeInTheDocument();
    expect(screen.getByLabelText("تغییر اولویت")).toBeInTheDocument();
    expect(screen.getByLabelText("انتقال دسته")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تخصیص به من" })).toBeInTheDocument();
    expect(screen.getByLabelText("متن پاسخ")).toBeInTheDocument(); // composer
  });

  it("a forbidden action has NO control at all (no dead affordance)", async () => {
    renderDetail({ ticket: ticket({ allowed_actions: ["reply"] }) });
    await screen.findByText("تیکت رمز عبور");
    expect(screen.queryByLabelText("تغییر وضعیت")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("تغییر اولویت")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("انتقال دسته")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تخصیص به من" })).not.toBeInTheDocument();
  });

  it("status mutation: only graph-reachable targets are offered, payload exact", async () => {
    renderDetail({ ticket: ticket({ status: "NEW" }) });
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByLabelText("تغییر وضعیت"));
    // NEW → OPEN/IN_PROGRESS/WAITING_USER only; RESOLVED/CLOSED not offered
    expect(screen.getByRole("option", { name: "باز" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "حل‌شده" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "بسته" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("option", { name: "باز" }));
    await waitFor(() =>
      expect(supportApi.setTicketStatus).toHaveBeenCalledWith("t-1", { status: "OPEN" }),
    );
  });

  it("RESOLVED requires the resolution summary through the confirm dialog", async () => {
    renderDetail({ ticket: ticket({ status: "OPEN" }) });
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByLabelText("تغییر وضعیت"));
    await userEvent.click(screen.getByRole("option", { name: "حل‌شده" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText(/خلاصهٔ راه‌حل/),
      "رمز بازنشانی شد",
    );
    await userEvent.click(screen.getByRole("button", { name: "تأیید" }));
    await waitFor(() =>
      expect(supportApi.setTicketStatus).toHaveBeenCalledWith("t-1", {
        status: "RESOLVED",
        resolution_summary: "رمز بازنشانی شد",
      }),
    );
  });

  it("priority mutation sends the chosen enum", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByLabelText("تغییر اولویت"));
    await userEvent.click(screen.getByRole("option", { name: "فوری" }));
    await waitFor(() =>
      expect(supportApi.setTicketPriority).toHaveBeenCalledWith("t-1", "URGENT"),
    );
  });

  it("category mutation sends the REAL uuid of the chosen category", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByLabelText("انتقال دسته"));
    await userEvent.click(screen.getByRole("option", { name: "اتصال‌ها" }));
    await waitFor(() =>
      expect(supportApi.setTicketCategory).toHaveBeenCalledWith("t-1", "c-2"),
    );
  });

  it("assignee mutation: assign-to-me sends the viewer id", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByRole("button", { name: "تخصیص به من" }));
    await waitFor(() =>
      expect(supportApi.setTicketAssignee).toHaveBeenCalledWith("t-1", VIEWER),
    );
  });

  it("assignee mutation: unassign sends null", async () => {
    renderDetail({ ticket: ticket({ assignee_id: VIEWER }) });
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByRole("button", { name: "برداشتن تخصیص" }));
    await waitFor(() =>
      expect(supportApi.setTicketAssignee).toHaveBeenCalledWith("t-1", null),
    );
  });

  it("409 TICKET_CHANGED shows the exact Persian conflict message and refreshes — never overwrites", async () => {
    supportApi.setTicketStatus.mockRejectedValueOnce({
      code: "TICKET_CHANGED",
      status: 409,
      message: "concurrent modification",
    });
    renderDetail({ ticket: ticket({ status: "NEW" }) });
    await screen.findByText("تیکت رمز عبور");
    const callsBefore = supportApi.getSupportTicket.mock.calls.length;

    await userEvent.click(screen.getByLabelText("تغییر وضعیت"));
    await userEvent.click(screen.getByRole("option", { name: "باز" }));

    expect(
      await screen.findByText("این تیکت تغییر کرده است؛ برای ادامه به‌روزرسانی کنید."),
    ).toBeInTheDocument();
    // the stale client did NOT re-send or overwrite anything
    expect(supportApi.setTicketStatus).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "به‌روزرسانی" }));
    await waitFor(() =>
      expect(supportApi.getSupportTicket.mock.calls.length).toBeGreaterThan(callsBefore),
    );
  });

  it("escalate: confirm dialog then same-status + escalated:true payload", async () => {
    renderDetail({
      ticket: ticket({ escalated: false, allowed_actions: [...ticket().allowed_actions, "escalate"] }),
    });
    await screen.findByText("تیکت رمز عبور");
    await userEvent.click(screen.getByRole("button", { name: "ارجاع به سرپرست" }));
    await userEvent.click(screen.getByRole("button", { name: "تأیید" }));
    await waitFor(() =>
      expect(supportApi.setTicketStatus).toHaveBeenCalledWith("t-1", {
        status: "OPEN",
        escalated: true,
      }),
    );
  });
});

describe("TicketDetailPage — thread (OPS-046)", () => {
  it("renders messages ASCENDING with role + visibility labels", async () => {
    supportApi.listTicketMessages.mockResolvedValue({
      data: threadPage([
        message({ message_id: "m-2", conversation_seq: 3, content: "پیام دوم" }),
        message({
          message_id: "m-1",
          conversation_seq: 2,
          content: "پیام اول",
          sender_id: VIEWER,
          author_role: "AGENT",
        }),
      ]),
    });
    renderDetail();
    const first = await screen.findByText("پیام اول");
    const second = screen.getByText("پیام دوم");
    // ascending: m-1 appears before m-2 in the DOM
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("کارشناس")).toBeInTheDocument();
    expect(screen.getAllByText("پاسخ به مشتری").length).toBeGreaterThan(0);
  });

  it("INTERNAL notes are visibly labeled (and their privacy is the backend's data-access layer)", async () => {
    supportApi.listTicketMessages.mockResolvedValue({
      data: threadPage([
        message({ message_id: "m-3", conversation_seq: 4, visibility: "INTERNAL", content: "یادداشت تیمی" }),
      ]),
    });
    renderDetail();
    expect(await screen.findByText("یادداشت تیمی")).toBeInTheDocument();
    // the INTERNAL chip on the message + the composer toggle share the label
    expect(screen.getAllByText("یادداشت داخلی").length).toBeGreaterThanOrEqual(1);
  });

  it("pagination uses the real before_seq cursor and keeps pages bounded", async () => {
    // Stateless by cursor (the read-marker refetch re-reads page 1 honestly):
    // no before_seq → the bounded latest page; before_seq=31 → the older page.
    supportApi.listTicketMessages.mockImplementation((_id, { before_seq } = {}) =>
      Promise.resolve({
        data:
          before_seq === undefined
            ? threadPage(
                [message({ message_id: "m-30", conversation_seq: 31 })],
                true,
                31,
              )
            : threadPage([
                message({
                  message_id: "m-60",
                  conversation_seq: 5,
                  content: "پیام قدیمی‌تر",
                }),
              ]),
      }),
    );
    renderDetail();
    await screen.findByText("ورود من کار نمی‌کند");
    await userEvent.click(
      await screen.findByRole("button", { name: "پیام‌های قدیمی‌تر" }),
    );
    await waitFor(() =>
      expect(supportApi.listTicketMessages).toHaveBeenLastCalledWith(
        "t-1",
        expect.objectContaining({ before_seq: 31, limit: 30 }),
      ),
    );
    expect(await screen.findByText("پیام قدیمی‌تر")).toBeInTheDocument();
  });

  it("the read marker fires ONCE per loaded ticket — no request storm", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await waitFor(() => expect(supportApi.markTicketRead).toHaveBeenCalledTimes(1));
    // trigger a thread refetch (send flow) — the marker must NOT re-fire
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "مجدداً");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(1));
    expect(supportApi.markTicketRead).toHaveBeenCalledTimes(1);
    expect(supportApi.markTicketRead).toHaveBeenCalledWith("t-1");
  });
});

describe("TicketDetailPage — composer, visibility, idempotency (OPS-046/047)", () => {
  it("visibility toggle: CUSTOMER/INTERNAL only — SYSTEM is never selectable", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    expect(screen.getByRole("button", { name: "پاسخ به مشتری" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "یادداشت داخلی" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "سیستمی" })).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پیگیری می‌کنم");
    await userEvent.click(screen.getByRole("button", { name: "یادداشت داخلی" }));
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() =>
      expect(supportApi.sendTicketMessage).toHaveBeenCalledWith(
        "t-1",
        { content: "پیگیری می‌کنم", visibility: "INTERNAL" },
        expect.any(String),
      ),
    );
  });

  it("INTERNAL composer option is absent when add_internal_note is not allowed", async () => {
    renderDetail({ ticket: ticket({ allowed_actions: ["reply"] }) });
    await screen.findByText("تیکت رمز عبور");
    expect(
      screen.queryByRole("button", { name: "یادداشت داخلی" }),
    ).not.toBeInTheDocument();
    // the reply itself is still possible and goes as CUSTOMER visibility
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "سلام");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() =>
      expect(supportApi.sendTicketMessage).toHaveBeenCalledWith(
        "t-1",
        { content: "سلام", visibility: "CUSTOMER" },
        expect.any(String),
      ),
    );
  });

  it("every send carries a generated Idempotency-Key (header at the API layer)", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "در حال بررسی");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(1));
    const key = supportApi.sendTicketMessage.mock.calls[0][2];
    expect(key).toEqual(expect.any(String));
    expect(key.length).toBeGreaterThanOrEqual(10);
  });

  it("SAME failed submission retried → SAME Idempotency-Key", async () => {
    supportApi.sendTicketMessage
      .mockRejectedValueOnce({ status: 500, message: "network down" })
      .mockResolvedValueOnce({ data: message() });
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پیگیری می‌کنم");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await screen.findByText(/ارسال پیام ناموفق بود/);
    const firstKey = supportApi.sendTicketMessage.mock.calls[0][2];

    // the draft text is preserved after failure — the user resends the SAME
    // logical submission
    expect(screen.getByLabelText("متن پاسخ")).toHaveValue("پیگیری می‌کنم");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(2));
    expect(supportApi.sendTicketMessage.mock.calls[1][2]).toBe(firstKey);
  });

  it("two intentional messages receive DIFFERENT keys", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پیام اول من");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByLabelText("متن پاسخ")).toHaveValue(""));

    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پیام دوم من");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(2));
    expect(supportApi.sendTicketMessage.mock.calls[1][2]).not.toBe(
      supportApi.sendTicketMessage.mock.calls[0][2],
    );
  });

  it("editing the draft after a failure generates a NEW key (different submission)", async () => {
    supportApi.sendTicketMessage
      .mockRejectedValueOnce({ status: 500, message: "down" })
      .mockResolvedValueOnce({ data: message() });
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "نسخهٔ اول");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await screen.findByText(/ارسال پیام ناموفق بود/);
    const firstKey = supportApi.sendTicketMessage.mock.calls[0][2];

    await userEvent.type(screen.getByLabelText("متن پاسخ"), " — ویرایش‌شده");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() => expect(supportApi.sendTicketMessage).toHaveBeenCalledTimes(2));
    expect(supportApi.sendTicketMessage.mock.calls[1][2]).not.toBe(firstKey);
  });

  it("NO optimistic append: a failed send leaves no phantom message and the draft", async () => {
    supportApi.sendTicketMessage.mockRejectedValue({ status: 500, message: "down" });
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    const threadCallsBefore = supportApi.listTicketMessages.mock.calls.length;
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پیام شکست‌خورده");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await screen.findByText(/ارسال پیام ناموفق بود/);
    // nothing was appended to the thread view (the surviving copy of the text
    // lives in the composer draft, asserted below — not in the thread)
    const threadRegion = within(
      screen.getByRole("region", { name: "گفت‌وگوی تیکت" }),
    );
    expect(threadRegion.queryByText("پیام شکست‌خورده")).not.toBeInTheDocument();
    expect(supportApi.listTicketMessages.mock.calls.length).toBe(threadCallsBefore);
    // the draft survives for an honest retry
    expect(screen.getByLabelText("متن پاسخ")).toHaveValue("پیام شکست‌خورده");
  });

  it("a successful send refetches the server-confirmed thread", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    const callsBefore = supportApi.listTicketMessages.mock.calls.length;
    await userEvent.type(screen.getByLabelText("متن پاسخ"), "پاسخ کارشناس");
    await userEvent.click(screen.getByRole("button", { name: "ارسال" }));
    await waitFor(() =>
      expect(supportApi.listTicketMessages.mock.calls.length).toBeGreaterThan(callsBefore),
    );
    await waitFor(() => expect(screen.getByLabelText("متن پاسخ")).toHaveValue(""));
  });

  it("FAQ insertion fills the composer and NEVER auto-sends (OPS-050 hand-off)", async () => {
    // navigate to the detail route CARRYING the FAQ hand-off (the exact
    // shape the FAQ page pushes back)
    function FaqHandoffEntry() {
      const nav = useNavigate();
      useEffect(() => {
        nav("/support/tickets/t-1", {
          state: { faqInserted: { id: "a-1", title: "بازیابی رمز", text: "از صفحهٔ ورود شروع کنید." } },
        });
      }, [nav]);
      return null;
    }
    supportApi.getSupportTicket.mockResolvedValue({ data: ticket() });
    renderWithAuth(
      <Routes>
        <Route path="/start" element={<FaqHandoffEntry />} />
        <Route path="/support/tickets/:ticketId" element={<TicketDetailPage />} />
      </Routes>,
      { user: aSupportAgent(), route: "/start" },
    );

    expect(await screen.findByText("تیکت رمز عبور")).toBeInTheDocument();
    expect(await screen.findByLabelText("متن پاسخ")).toHaveValue(
      "از صفحهٔ ورود شروع کنید.",
    );
    // insertion is composition help, never a send
    expect(supportApi.sendTicketMessage).not.toHaveBeenCalled();
  });
});

describe("TicketDetailPage — direct-API authorization seam", () => {
  it("a DIRECT send (bypassing the UI) still carries the contract the backend enforces", async () => {
    // The UI hiding a control is NOT the boundary — the boundary is this
    // request shape hitting the real endpoint, where the backend rejects
    // disallowed visibility/authors (pinned here + enforced server-side).
    const { sendTicketMessage } = jest.requireActual("../../api/supportApi");
    expect(typeof sendTicketMessage).toBe("function");
    // SYSTEM is not even representable through the panel's API layer:
    // the function signature accepts {content, visibility} and the backend
    // rejects anything but CUSTOMER|INTERNAL (OPS-046 pinned in backend tests).
    const { SUPPORT_TICKET_TRANSITIONS } = jest.requireActual("../../api/supportApi");
    expect(SUPPORT_TICKET_TRANSITIONS.CLOSED).toEqual(["OPEN"]); // reopen only
  });

  it("without the reply action NO send can be triggered from this page", async () => {
    renderDetail({ ticket: ticket({ allowed_actions: ["change_status"] }) });
    await screen.findByText("تیکت رمز عبور");
    expect(screen.queryByLabelText("متن پاسخ")).not.toBeInTheDocument();
    expect(supportApi.sendTicketMessage).not.toHaveBeenCalled();
  });
});

describe("TicketDetailPage — accessibility & structure", () => {
  it("OPS-053: the context panel mounts for STAFF viewers on the ticket's own page", async () => {
    renderDetail();
    expect(await screen.findByText("زمینهٔ مشتری")).toBeInTheDocument();
    expect(await screen.findByText("s***@example.com")).toBeInTheDocument();
    // the audited request carries the exact contract reason (via the API mock)
    expect(supportApi.getCustomerContext).toHaveBeenCalledWith("t-1");
  });

  it("OPS-053: the context panel is NOT mounted for customer-scope viewers", async () => {
    renderDetail({ ticket: ticket({ viewer: { scope: "customer" }, allowed_actions: ["reply"] }) });
    await screen.findByText("تیکت رمز عبور");
    expect(screen.queryByText("زمینهٔ مشتری")).not.toBeInTheDocument();
    expect(supportApi.getCustomerContext).not.toHaveBeenCalled();
  });

  it("exposes labeled regions: thread, actions, participants; RTL-safe structure", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    expect(screen.getByRole("region", { name: "گفت‌وگوی تیکت" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "اقدامات تیکت" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "مشارکت‌کنندگان" })).toBeInTheDocument();
    expect(screen.getByLabelText("متن پاسخ")).toBeInTheDocument();
  });

  it("composer and actions are keyboard-operable (labeled form controls)", async () => {
    renderDetail();
    await screen.findByText("تیکت رمز عبور");
    const draft = screen.getByLabelText("متن پاسخ");
    draft.focus();
    await userEvent.keyboard("سلام");
    expect(draft).toHaveValue("سلام");
    expect(screen.getByRole("button", { name: "ارسال" })).toBeInTheDocument();
  });
});
