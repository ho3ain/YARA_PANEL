import { useEffect } from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useNavigate, useLocation } from "react-router-dom";

import FaqPage from "./FaqPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as contentApi from "../../api/contentApi";

jest.mock("../../api/contentApi");

const aSupportAgent = () =>
  aPharmacistUser({ role: "support", permissions: ["support.ticket.read"] });

const ARTICLES = {
  items: [
    {
      id: "a-1",
      slug: "reset-password",
      title: "بازیابی رمز عبور",
      summary: "از صفحهٔ ورود، «رمز را فراموش کرده‌ام» را انتخاب کنید.",
      cover_url: null,
      language: "fa",
      reading_minutes: 2,
      published_at: "2026-08-01T00:00:00Z",
      topic: { id: "t-1", name: "حساب کاربری", slug: "account" },
    },
    {
      id: "a-2",
      slug: "connection-code",
      title: "کد اتصال",
      summary: "کد اتصال ۱۰ دقیقه اعتبار دارد.",
      cover_url: null,
      language: "fa",
      reading_minutes: 1,
      published_at: "2026-08-02T00:00:00Z",
      topic: null,
    },
  ],
  page: 1,
  limit: 10,
  total: 2,
  has_more: false,
};

/** Navigates to the FAQ page carrying the composer's insert hand-off. */
function InsertEntry() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/support/faq", {
      state: { faqInsert: { returnTo: "/support/tickets/t-9" } },
    });
  }, [navigate]);
  return null;
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div>
      <span>back-at-composer</span>
      <span data-testid="inserted">
        {JSON.stringify(location.state?.faqInserted ?? null)}
      </span>
    </div>
  );
}

// renderWithAuth owns the ONE MemoryRouter (initialEntries=[route]).
function renderFaq({ route = "/support/faq", withInsertEntry = false } = {}) {
  return renderWithAuth(
    <Routes>
      {withInsertEntry && <Route path="/start" element={<InsertEntry />} />}
      <Route path="/support/faq" element={<FaqPage />} />
      <Route path="/support/tickets/:ticketId" element={<LocationProbe />} />
    </Routes>,
    { user: aSupportAgent(), route },
  );
}

describe("FaqPage (OPS-050)", () => {
  it("renders a loading skeleton while the request is pending", () => {
    contentApi.listContentArticles.mockReturnValue(new Promise(() => {}));
    renderFaq();
    expect(screen.getByLabelText("در حال بارگذاری")).toBeInTheDocument();
    expect(screen.getByLabelText("فهرست پرسش‌های متداول")).toBeInTheDocument();
  });

  it("renders the REAL API response (title + summary + topic)", async () => {
    contentApi.listContentArticles.mockResolvedValue({ data: ARTICLES });
    renderFaq();
    expect(await screen.findByText("بازیابی رمز عبور")).toBeInTheDocument();
    expect(
      screen.getByText("از صفحهٔ ورود، «رمز را فراموش کرده‌ام» را انتخاب کنید."),
    ).toBeInTheDocument();
    expect(screen.getByText("حساب کاربری")).toBeInTheDocument();
    // bounded server request: page/limit are sent, nothing fetches "all"
    expect(contentApi.listContentArticles).toHaveBeenCalledWith({
      q: undefined,
      page: 1,
      limit: 10,
    });
  });

  it("sends the server `q` search parameter (no client-side filtering)", async () => {
    contentApi.listContentArticles.mockResolvedValue({ data: ARTICLES });
    renderFaq();
    await screen.findByText("بازیابی رمز عبور");
    await userEvent.type(
      screen.getByLabelText("جست‌وجو در پرسش‌های متداول"),
      "رمز",
    );
    await userEvent.click(screen.getByRole("button", { name: "جست‌وجو" }));
    await waitFor(() =>
      expect(contentApi.listContentArticles).toHaveBeenLastCalledWith({
        q: "رمز",
        page: 1,
        limit: 10,
      }),
    );
  });

  it("renders the truthful empty state (no fabricated rows)", async () => {
    contentApi.listContentArticles.mockResolvedValue({
      data: { items: [], page: 1, limit: 10, total: 0, has_more: false },
    });
    renderFaq();
    expect(await screen.findByText("موردی یافت نشد.")).toBeInTheDocument();
  });

  it("renders the error state with retry, and retry re-requests", async () => {
    contentApi.listContentArticles
      .mockRejectedValueOnce({ status: 500, message: "boom" })
      .mockResolvedValueOnce({ data: ARTICLES });
    renderFaq();
    expect(
      await screen.findByText(/دریافت پرسش‌های متداول ناموفق بود/),
    ).toBeInTheDocument();
    // a failed request is NEVER rendered as empty
    expect(screen.queryByText("موردی یافت نشد.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("بازیابی رمز عبور")).toBeInTheDocument();
  });

  it("renders 403 as a distinct FORBIDDEN state (never as empty data)", async () => {
    contentApi.listContentArticles.mockRejectedValue({
      status: 403,
      message: "You do not have access to this resource",
    });
    renderFaq();
    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(screen.queryByText("موردی یافت نشد.")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/دریافت پرسش‌های متداول ناموفق بود/),
    ).not.toBeInTheDocument();
  });

  it("insert mode: selecting an entry navigates back with the text — no send, no mutation", async () => {
    contentApi.listContentArticles.mockResolvedValue({ data: ARTICLES });
    renderFaq({ route: "/start", withInsertEntry: true });
    await screen.findByText("بازیابی رمز عبور");
    await userEvent.click(
      screen.getByRole("button", { name: /درج «بازیابی رمز عبور» در پاسخ/ }),
    );
    await waitFor(() =>
      expect(screen.getByText("back-at-composer")).toBeInTheDocument(),
    );
    const inserted = JSON.parse(screen.getByTestId("inserted").textContent);
    expect(inserted).toEqual({
      id: "a-1",
      title: "بازیابی رمز عبور",
      text: "از صفحهٔ ورود، «رمز را فراموش کرده‌ام» را انتخاب کنید.",
    });
    // insert is a pure navigation hand-off: the FAQ page performs NO write
    expect(contentApi.listContentArticles).toHaveBeenCalledTimes(1);
  });

  it("outside insert mode rows are not buttons (no dead insert affordance)", async () => {
    contentApi.listContentArticles.mockResolvedValue({ data: ARTICLES });
    renderFaq();
    await screen.findByText("بازیابی رمز عبور");
    expect(
      screen.queryByRole("button", { name: /درج «بازیابی رمز عبور» در پاسخ/ }),
    ).not.toBeInTheDocument();
  });
});
