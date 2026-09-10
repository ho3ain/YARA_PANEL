import { Routes, Route, useLocation } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import SupportInboxPage from "./SupportInboxPage";
import TicketDetailPage from "./TicketDetailPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as supportApi from "../../api/supportApi";

jest.mock("../../api/supportApi", () => {
  const actual = jest.requireActual("../../api/supportApi");
  return {
    ...actual,
    listSupportTickets: jest.fn(),
    listSupportCategories: jest.fn(),
    getSupportTicket: jest.fn(),
    listTicketMessages: jest.fn(),
    markTicketRead: jest.fn(),
  };
});

/**
 * OPS-051 gate — the Support Inbox against the REAL OPS-043 contract.
 * Every filter test asserts the ACTUAL API request payload (never just the
 * visual state); a failed/forbidden request is never rendered as empty data;
 * state lives in the URL so one change is exactly one request.
 */

const VIEWER_ID = "11111111-1111-1111-1111-111111111111";
const aSupportAgent = () =>
  aPharmacistUser({ role: "support", permissions: ["support.ticket.read"] });

const ticket = (over = {}) => ({
  conversation_id: "t-1",
  subject: "تیکت اول",
  status: "OPEN",
  priority: "NORMAL",
  category_id: "c-1",
  assignee_id: null,
  escalated: false,
  created_at: "2026-09-01T10:00:00Z",
  updated_at: "2026-09-09T10:00:00Z",
  ...over,
});

const page = (items, total = items.length) => ({
  total,
  page: 1,
  limit: 20,
  items,
});

const CATEGORIES = {
  items: [
    { id: "c-1", slug: "account", name_fa: "حساب کاربری", parent_id: null },
    { id: "c-2", slug: "connection", name_fa: "اتصال‌ها", parent_id: null },
  ],
};

function renderInbox({ route = "/support/tickets", withDetail = false } = {}) {
  return renderWithAuth(
    <Routes>
      <Route path="/support/tickets" element={<SupportInboxPage />} />
      {withDetail && (
        <Route path="/support/tickets/:ticketId" element={<TicketDetailPage />} />
      )}
    </Routes>,
    { user: aSupportAgent(), route },
  );
}

const DETAIL = {
  conversation_id: "t-1",
  subject: "تیکت اول",
  status: "OPEN",
  priority: "NORMAL",
  category_id: "c-1",
  assignee_id: null,
  escalated: false,
  created_at: "2026-09-01T10:00:00Z",
  updated_at: "2026-09-09T10:00:00Z",
  viewer: { scope: "staff" },
  allowed_actions: ["reply"],
  participants: [],
  messages_preview: [],
};

beforeEach(() => {
  supportApi.listSupportTickets.mockReset();
  supportApi.listSupportCategories.mockReset();
  supportApi.getSupportTicket.mockReset();
  supportApi.listTicketMessages.mockReset();
  supportApi.markTicketRead.mockReset();
  supportApi.listSupportCategories.mockResolvedValue({ data: CATEGORIES });
  supportApi.getSupportTicket.mockResolvedValue({ data: DETAIL });
  supportApi.listTicketMessages.mockResolvedValue({
    data: { items: [], next_before_seq: null, has_more: false },
  });
  supportApi.markTicketRead.mockResolvedValue({ data: {} });
});

describe("SupportInboxPage — states", () => {
  it("shows the loading skeleton while the request is pending", () => {
    supportApi.listSupportTickets.mockReturnValue(new Promise(() => {}));
    renderInbox();
    expect(screen.getByLabelText("در حال بارگذاری")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "صندوق تیکت‌های پشتیبانی" })).toBeInTheDocument();
  });

  it("renders the REAL list projection (subject/status/priority/category/assignee/escalated)", async () => {
    supportApi.listSupportTickets.mockResolvedValue({
      data: page([
        ticket(),
        ticket({
          conversation_id: "t-2",
          subject: "تیکت دوم",
          status: "NEW",
          priority: "URGENT",
          category_id: "c-unknown",
          assignee_id: VIEWER_ID,
          escalated: true,
        }),
      ]),
    });
    renderInbox();

    expect(await screen.findByText("تیکت اول")).toBeInTheDocument();
    expect(screen.getByText("تیکت دوم")).toBeInTheDocument();
    expect(screen.getByText("حساب کاربری")).toBeInTheDocument(); // REAL category name
    expect(screen.getByText("c-unknown")).toBeInTheDocument(); // unknown id stays raw, never renamed
    // unassigned chip in the row + the saved-view preset both use the label
    expect(screen.getAllByText("تخصیص‌نیافته").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("من")).toBeInTheDocument();
    expect(screen.getByText("ارجاع‌شده")).toBeInTheDocument();
    // the initial request is bounded and scoped: page 1, default sort, no organization_id
    expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith({
      page: 1,
      limit: 20,
      sort: "updated_desc",
    });
  });

  it("empty with NO filters is «هنوز تیکتی ثبت نشده است»", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    expect(await screen.findByText("هنوز تیکتی ثبت نشده است.")).toBeInTheDocument();
  });

  it("empty WITH filters says so — and the request carried the filter", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox({ route: "/support/tickets?status=OPEN" });
    expect(await screen.findByText("با این معیارها تیکتی یافت نشد.")).toBeInTheDocument();
    expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: ["OPEN"], page: 1 }),
    );
  });

  it("a server error is an ERROR state with retry — never empty data", async () => {
    supportApi.listSupportTickets
      .mockRejectedValueOnce({ status: 500, message: "boom" })
      .mockResolvedValueOnce({ data: page([ticket()]) });
    renderInbox();

    expect(
      await screen.findByText("دریافت فهرست تیکت‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
    expect(screen.queryByText("هنوز تیکتی ثبت نشده است.")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("تیکت اول")).toBeInTheDocument();
  });

  it("403 is a distinct FORBIDDEN state — never «zero tickets»", async () => {
    supportApi.listSupportTickets.mockRejectedValue({
      status: 403,
      message: "You do not have access to the support inbox",
    });
    renderInbox();

    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(screen.queryByText("هنوز تیکتی ثبت نشده است.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("دریافت فهرست تیکت‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("تیکت اول")).not.toBeInTheDocument();
  });
});

describe("SupportInboxPage — every filter asserts its exact request", () => {
  it("status filter → repeatable-array payload", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("combobox", { name: "وضعیت" }));
    await userEvent.click(screen.getByRole("option", { name: "باز" }));

    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith({
        page: 1,
        limit: 20,
        sort: "updated_desc",
        status: ["OPEN"],
      }),
    );
  });

  it("priority filter → exact payload", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("combobox", { name: "اولویت" }));
    await userEvent.click(screen.getByRole("option", { name: "فوری" }));

    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ priority: ["URGENT"], page: 1 }),
      ),
    );
  });

  it("category filter sends the REAL uuid of the chosen category", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("combobox", { name: "دسته‌بندی" }));
    await userEvent.click(screen.getByRole("option", { name: "اتصال‌ها" }));

    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: "c-2", page: 1 }),
      ),
    );
  });

  it("assignee filter → me | none payloads", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("combobox", { name: "کارشناس" }));
    await userEvent.click(screen.getByRole("option", { name: "تخصیص‌یافته به من" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ assignee: "me" }),
      ),
    );

    await userEvent.click(screen.getByRole("combobox", { name: "کارشناس" }));
    await userEvent.click(screen.getByRole("option", { name: "تخصیص‌نیافته" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ assignee: "none" }),
      ),
    );
  });

  it("escalated filter → boolean payload (false is a REAL filter)", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("combobox", { name: "وضعیت ارجاع" }));
    await userEvent.click(screen.getByRole("option", { name: "ارجاع‌شده" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ escalated: true }),
      ),
    );

    await userEvent.click(screen.getByRole("combobox", { name: "وضعیت ارجاع" }));
    await userEvent.click(screen.getByRole("option", { name: "بدون ارجاع" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ escalated: false }),
      ),
    );
  });

  it("date range → inclusive ISO bounds on the REAL updated_at filter", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    const from = screen.getByLabelText("به‌روزرسانی از");
    await userEvent.type(from, "2026-09-01");
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ updated_from: "2026-09-01T00:00:00Z" }),
      ),
    );

    const to = screen.getByLabelText("تا");
    await userEvent.type(to, "2026-09-09");
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ updated_to: "2026-09-09T23:59:59Z" }),
      ),
    );
  });

  it("q search (form submit) → bounded q payload", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.type(
      screen.getByLabelText("جست‌وجو در موضوع و پیام‌ها"),
      "رمز عبور",
    );
    await userEvent.click(screen.getByRole("button", { name: "جست‌وجو" }));

    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "رمز عبور", page: 1 }),
      ),
    );
  });

  it("one filter change = exactly ONE new request", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");
    supportApi.listSupportTickets.mockClear();

    await userEvent.click(screen.getByRole("combobox", { name: "اولویت" }));
    await userEvent.click(screen.getByRole("option", { name: "زیاد" }));

    await waitFor(() => expect(supportApi.listSupportTickets).toHaveBeenCalledTimes(1));
    expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
      expect.objectContaining({ priority: ["HIGH"] }),
    );
  });

  it("pagination is URL state: page/limit come from the URL, changes reset to the exact page", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([], 45) });
    renderInbox({ route: "/support/tickets?page=2&limit=20" });
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, limit: 20 }),
      ),
    );

    // rows-per-page change → new limit, back to page 1, ONE request
    supportApi.listSupportTickets.mockClear();
    await userEvent.click(screen.getByLabelText("تعداد در صفحه"));
    await userEvent.click(screen.getByRole("option", { name: /50/ }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenCalledTimes(1),
    );
    expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
      expect.objectContaining({ limit: 50, page: 1 }),
    );
  });
});

describe("SupportInboxPage — saved views & truthfulness", () => {
  it("«تیکت‌های من» preset → assignee=me", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("button", { name: "تیکت‌های من" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ assignee: "me" }),
      ),
    );
  });

  it("«تخصیص‌نیافته» preset → assignee=none", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    await userEvent.click(screen.getByRole("button", { name: "تخصیص‌نیافته" }));
    await waitFor(() =>
      expect(supportApi.listSupportTickets).toHaveBeenLastCalledWith(
        expect.objectContaining({ assignee: "none" }),
      ),
    );
  });

  it("NO Overdue saved view exists — no SLA contract, no fake overdue", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([]) });
    renderInbox();
    await screen.findByText("هنوز تیکتی ثبت نشده است.");

    expect(screen.queryByText(/سرسید|Overdue|دیرکرد/i)).not.toBeInTheDocument();
    // the ONLY saved views are the two honest assignee presets (+ the
    // conditional clear chip); no overdue/SLA view anywhere
    const presetTexts = screen
      .getAllByRole("button")
      .map((b) => b.textContent)
      .filter((t) => t && t.trim());
    expect(presetTexts).toEqual(expect.arrayContaining(["تیکت‌های من", "تخصیص‌نیافته"]));
    expect(presetTexts.join("|")).not.toMatch(/سرسید|Overdue|دیرکرد/i);
  });

  it("no unrestricted client-side aggregation: every request is bounded, scoped server-side", async () => {
    supportApi.listSupportTickets.mockResolvedValue({
      data: page([ticket()], 5000),
    });
    renderInbox();
    await screen.findByText("تیکت اول");

    for (const call of supportApi.listSupportTickets.mock.calls) {
      const params = call[0];
      expect(params.limit).toBeLessThanOrEqual(100);
      expect(params.page).toBeGreaterThanOrEqual(1);
      expect(params).not.toHaveProperty("organization_id");
    }
    // the taxonomy is the ONLY other read, fetched once — no polling loops
    expect(supportApi.listSupportCategories).toHaveBeenCalledTimes(1);
  });

  it("total comes from the SERVER (pagination math never guesses)", async () => {
    supportApi.listSupportTickets.mockResolvedValue({
      data: page([ticket()], 5000),
    });
    renderInbox();
    await screen.findByText("تیکت اول");
    // TablePagination count is the server total (5000 rows), not items.length
    expect(screen.getByText(/۵٬۰۰۰|5,000|5000/)).toBeInTheDocument();
  });
});

describe("SupportInboxPage — navigation & accessibility", () => {
  function LocationProbe() {
    const location = useLocation();
    return <span data-testid="loc">{location.pathname}</span>;
  }

  it("a row's subject link navigates to the canonical detail route", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([ticket()]) });
    renderWithAuth(
      <Routes>
        <Route path="/support/tickets" element={<SupportInboxPage />} />
        <Route path="/support/tickets/:ticketId" element={<TicketDetailPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>,
      { user: aSupportAgent(), route: "/support/tickets" },
    );

    await userEvent.click(await screen.findByText("تیکت اول"));
    // the REAL detail workspace renders (subject from GET /support/tickets/:id)
    expect(await screen.findByText("تیکت اول")).toBeInTheDocument();
    expect(supportApi.getSupportTicket).toHaveBeenCalledWith("t-1");
  });

  it("subject links are real focusable anchors (keyboard-activatable)", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([ticket()]) });
    renderInbox({ withDetail: true });

    const link = await screen.findByRole("link", { name: "مشاهدهٔ تیکت تیکت اول" });
    expect(link).toHaveAttribute("href", "/support/tickets/t-1");
    link.focus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("اقدامات")).toBeInTheDocument();
  });

  it("rows are NOT clickable surfaces — only the subject link navigates", async () => {
    supportApi.listSupportTickets.mockResolvedValue({ data: page([ticket()]) });
    renderInbox({ withDetail: true });

    await screen.findByText("تیکت اول");
    // the row itself carries no click behaviour (no onclick, not a link)
    const row = screen.getByRole("row", { name: /تیکت اول/ });
    expect(row).not.toHaveAttribute("onclick");
    // cells other than the link are plain text, not buttons/links
    expect(screen.getByRole("cell", { name: "باز" }).tagName).toBe("TD");
  });
});
