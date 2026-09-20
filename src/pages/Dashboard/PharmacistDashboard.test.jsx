import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacistDashboard, { faNum } from "./PharmacistDashboard";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

/**
 * OPS-070 v2 (Pharmacy Phase-1) — the dashboard renders ONLY server-computed
 * operational data.
 *
 * The honest-placeholder guarantees are preserved and sharpened: while the
 * projection is loading or has failed, NO KPI number may exist in the DOM;
 * the fabricated metrics of lore (120 / 18 / 72 / 5) may never appear in any
 * state. In the success state every rendered number must be EXACTLY what the
 * backend returned — zeros included (a zero in a success response is a
 * query-derived truth, not a placeholder).
 *
 * PRODUCT BOUNDARY (Phase-1): no customers card, no inventory/low-stock card,
 * no CRM analytics — and no patient PII anywhere (the refill center shows the
 * backend's opaque short patient reference only).
 */

const SERVER_DATA = {
  pharmacy_id: "aaaaaaa1-0000-0000-0000-000000000001",
  pharmacy_name: "مرکزی",
  generated_at: "2026-09-14T08:30:00.000Z",
  action_center: { pending_refills: 2, approved_refills: 1 },
  refills: { PENDING: 2, APPROVED: 1, REJECTED: 1, FULFILLED: 3 },
  prescriptions: {
    today: 4,
    this_week: 9,
    total: 57,
    by_status: {
      PENDING: 5,
      ACCEPTED: 12,
      REJECTED: 2,
      CONVERTED: 3,
      CANCELLED: 1,
      EXPIRED: 0,
      FILLED: 34,
    },
  },
  refill_center: {
    state: "ok",
    items: [
      {
        id: "r-1",
        patient_ref: "ab12cd34",
        medication_name: "Metformin 500",
        status: "PENDING",
        created_at: "2026-09-13T10:00:00.000Z",
      },
      {
        id: "r-2",
        patient_ref: "ef56ab78",
        medication_name: null,
        status: "APPROVED",
        created_at: "2026-09-12T09:00:00.000Z",
      },
    ],
  },
  medication_usage: {
    state: "ok",
    items: [
      { name: "دارو A", prescriptions_count: 42 },
      { name: "دارو B", prescriptions_count: 31 },
    ],
  },
};

function mockDashboard({
  data,
  isPending = false,
  isFetching = false,
  isError = false,
  refetch = jest.fn(),
} = {}) {
  jest.spyOn(hooks, "usePharmacyDashboard").mockReturnValue({
    data,
    isPending,
    isFetching,
    isError,
    refetch,
  });
}

describe("PharmacistDashboard — OPS-070 v2 (data-truthful, operational)", () => {
  afterEach(() => jest.resetAllMocks());

  it("loading state shows NO numbers at all — never a fabricated KPI", () => {
    mockDashboard({ isPending: true, data: undefined });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    // any standalone number in the DOM would be fabricated here: there IS no
    // data yet (the header date is a mixed words+digits string, not a KPI)
    expect(screen.queryByText(/^[\d۰-۹]+$/)).not.toBeInTheDocument();
    // the historical fake numbers may never appear in ANY state
    expect(screen.queryByText("120")).not.toBeInTheDocument();
    expect(screen.queryByText("18")).not.toBeInTheDocument();
    expect(screen.queryByText("72")).not.toBeInTheDocument();
    expect(screen.getAllByText(/در حال دریافت دادهٔ واقعی/)).toHaveLength(4);
  });

  it("error state says the load failed, offers retry, and renders NO numbers", async () => {
    const refetch = jest.fn();
    mockDashboard({ isError: true, data: undefined, refetch });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(
      screen.getByText(/دریافت اطلاعات داشبورد با مشکل مواجه شد/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^[\d۰-۹]+$/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("success state renders EXACTLY the server numbers — including real zeros", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    // refill KPI chips carry the server statuses verbatim (fa-IR digits)
    expect(
      screen.getByText(`در انتظار رسیدگی: ${faNum(2)}`),
    ).toBeInTheDocument();
    expect(screen.getByText(`تأییدشده: ${faNum(1)}`)).toBeInTheDocument();
    expect(screen.getByText(`ردشده: ${faNum(1)}`)).toBeInTheDocument();
    expect(screen.getByText(`تحویل‌شده: ${faNum(3)}`)).toBeInTheDocument();

    // prescription KPIs — exact server values
    expect(screen.getByText(faNum(4))).toBeInTheDocument(); // today
    expect(screen.getByText(faNum(9))).toBeInTheDocument(); // this week
    expect(screen.getByText(faNum(57))).toBeInTheDocument(); // total

    // the DB-pinned prescription status vocabulary — including the REAL zero
    // (EXPIRED: 0) and never an invented status
    expect(screen.getByText(`منقضی‌شده: ${faNum(0)}`)).toBeInTheDocument();
    expect(screen.getByText(`تحویل‌شده: ${faNum(34)}`)).toBeInTheDocument();
    expect(screen.queryByText(/partially_filled/i)).not.toBeInTheDocument();
  });

  it("action center shows the REAL actionable counts and routes to the refill queue", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    const pending = screen.getByRole("link", {
      name: `${faNum(2)} درخواست تمدید در انتظار رسیدگی`,
    });
    expect(pending).toHaveAttribute("href", "/pharmacy/refill-requests");
    const approved = screen.getByRole("link", {
      name: `${faNum(1)} تمدید تأییدشده آمادهٔ تحویل`,
    });
    expect(approved).toHaveAttribute("href", "/pharmacy/refill-requests");
  });

  it("action center at a real zero says so honestly — no fake alerts", () => {
    mockDashboard({
      data: {
        ...SERVER_DATA,
        action_center: { pending_refills: 0, approved_refills: 0 },
      },
    });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(
      screen.getByText(/مورد نیازمند اقدام فوری وجود ندارد/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /درخواست تمدید در انتظار رسیدگی/ }),
    ).toBeNull();
  });

  it("refill center renders the safe projection — opaque patient refs, no PII", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    const item = screen.getByRole("group", {
      name: "درخواست تمدید بیمار ab12cd34",
    });
    expect(within(item).getByText("بیمار ••••ab12cd34")).toBeInTheDocument();
    expect(within(item).getByText(/Metformin 500/)).toBeInTheDocument();
    // a null medication name degrades to an honest pointer, never a fake name
    const item2 = screen.getByRole("group", {
      name: "درخواست تمدید بیمار ef56ab78",
    });
    expect(within(item2).getByText(/در صف تمدید قابل مشاهده است/)).toBeInTheDocument();

    // NO identity data anywhere on the page (no phone-like strings; the
    // patient reference is the backend's opaque 8-char form, never a UUID)
    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toMatch(/(\+98|09\d{9})/);
    expect(bodyText).not.toContain("aaaaaaa1-0000");
  });

  it("refill center with nothing actionable shows the honest empty state", () => {
    mockDashboard({
      data: {
        ...SERVER_DATA,
        refill_center: { state: "empty", items: [] },
      },
    });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(
      screen.getByText(/هنوز درخواست تمدید نیازمند اقدامی وجود ندارد/),
    ).toBeInTheDocument();
  });

  it("medication usage renders the simple real aggregation (name — count)", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.getByText(`${faNum(1)}. دارو A`)).toBeInTheDocument();
    expect(screen.getByText(`${faNum(2)}. دارو B`)).toBeInTheDocument();
    expect(screen.getByText(`${faNum(42)} نسخه`)).toBeInTheDocument();
    expect(screen.getByText(`${faNum(31)} نسخه`)).toBeInTheDocument();
  });

  it("medication usage distinguishes insufficient_data from empty — different honest messages", () => {
    mockDashboard({
      data: {
        ...SERVER_DATA,
        medication_usage: { state: "insufficient_data", items: [] },
      },
    });
    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });
    expect(
      screen.getByText(/برای نمایش این بخش هنوز دادهٔ کافی وجود ندارد/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/هنوز نسخه‌ای در این داروخانه ثبت نشده است/),
    ).not.toBeInTheDocument();
  });

  it("medication usage at zero prescriptions shows the EMPTY state (not insufficient)", () => {
    mockDashboard({
      data: {
        ...SERVER_DATA,
        prescriptions: { ...SERVER_DATA.prescriptions, total: 0 },
        medication_usage: { state: "empty", items: [] },
      },
    });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(
      screen.getByText(/هنوز نسخه‌ای در این داروخانه ثبت نشده است/),
    ).toBeInTheDocument();
  });

  it("PRODUCT BOUNDARY: no customers card, no inventory card, no CRM analytics, no consultations", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toContain("مشتریان داروخانه");
    expect(bodyText).not.toContain("کم‌موجود");
    expect(bodyText).not.toContain("موجودی");
    expect(screen.queryByText(/مشاوره/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Consultation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/سگمنت|رفتار مشتری|تحلیل مشتری/)).not.toBeInTheDocument();
  });

  it("header shows the REAL pharmacy name, session email, and server generated_at; refresh re-calls the API", async () => {
    const refetch = jest.fn();
    mockDashboard({ data: SERVER_DATA, refetch });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.getByText("داروخانهٔ مرکزی")).toBeInTheDocument();
    expect(screen.getByText(/pharmacist@e2e\.invalid/)).toBeInTheDocument();
    // the last-updated stamp is the SERVER generated_at, rendered fa-IR
    const expectedStamp = new Date(SERVER_DATA.generated_at).toLocaleTimeString("fa-IR");
    expect(screen.getByText(new RegExp(expectedStamp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تازه‌سازی" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("an anonymous session never shows data — an explicit signed-out state instead", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: null });

    expect(screen.getByText(/وارد حساب کاربری خود شوید/)).toBeInTheDocument();
    expect(screen.queryByText("داروخانهٔ مرکزی")).not.toBeInTheDocument();
    expect(screen.queryByText(`در انتظار رسیدگی: ${faNum(2)}`)).not.toBeInTheDocument();
  });

  it("quick actions route to the four REAL pages only", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.getByRole("link", { name: "ثبت نسخه" })).toHaveAttribute(
      "href",
      "/pharmacy/prescriptions/create",
    );
    expect(screen.getByRole("link", { name: "نسخه‌ها" })).toHaveAttribute(
      "href",
      "/pharmacy/prescriptions",
    );
    expect(
      screen.getByRole("link", { name: "درخواست‌های تمدید" }),
    ).toHaveAttribute("href", "/pharmacy/refill-requests");
    expect(screen.getByRole("link", { name: "اتصال بیمار" })).toHaveAttribute(
      "href",
      "/pharmacy/connections",
    );
  });
});
