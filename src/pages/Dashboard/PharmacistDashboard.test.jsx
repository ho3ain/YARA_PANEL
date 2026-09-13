import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacistDashboard from "./PharmacistDashboard";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";

jest.mock("../../api/hooks");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

/**
 * OPS-070 — the dashboard renders ONLY server-computed numbers.
 *
 * The honest-placeholder guarantees of the pre-OPS-070 page are preserved and
 * sharpened: while the projection is loading or has failed, NO KPI number may
 * exist in the DOM (there is no data to number); the fabricated metrics of
 * lore (120 / 18 / 72 / 5) may never appear in any state. In the success
 * state every rendered number must be EXACTLY what the backend returned —
 * zeros included, because a zero in a success response is a query-derived
 * truth, not a placeholder.
 */

const SERVER_DATA = {
  pharmacy_id: "aaaaaaa1-0000-0000-0000-000000000001",
  generated_at: "2026-09-14T08:00:00.000Z",
  refills: { PENDING: 2, APPROVED: 0, REJECTED: 1, FULFILLED: 0 },
  customers: { total: 2, new_in_range: 1, range_days: 30 },
  inventory: { low_stock: 0 },
};

function mockDashboard({ data, isPending = false, isError = false, refetch = jest.fn() } = {}) {
  jest.spyOn(hooks, "usePharmacyDashboard").mockReturnValue({
    data,
    isPending,
    isError,
    refetch,
  });
}

describe("PharmacistDashboard — OPS-070 (data-truthful)", () => {
  afterEach(() => jest.resetAllMocks());

  it("loading state shows NO numbers at all — never a fabricated KPI", () => {
    mockDashboard({ isPending: true, data: undefined });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    // any number in the DOM would be fabricated here: there IS no data yet
    expect(screen.queryByText(/^[\d۰-۹]+$/)).not.toBeInTheDocument();
    // the historical fake numbers may never appear in ANY state
    expect(screen.queryByText("120")).not.toBeInTheDocument();
    expect(screen.queryByText("18")).not.toBeInTheDocument();
    expect(screen.queryByText("72")).not.toBeInTheDocument();
    expect(screen.getAllByText(/در حال دریافت شاخص‌های واقعی/)).toHaveLength(3);
  });

  it("error state says the load failed, offers retry, and renders NO numbers", async () => {
    const refetch = jest.fn();
    mockDashboard({ isError: true, data: undefined, refetch });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.getByText(/دریافت شاخص‌های داشبورد ناموفق بود/)).toBeInTheDocument();
    expect(screen.queryByText(/^[\d۰-۹]+$/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("success state renders EXACTLY the server numbers — including real zeros", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    // refill chips carry the server statuses verbatim
    expect(screen.getByText("در انتظار رسیدگی: 2")).toBeInTheDocument();
    expect(screen.getByText("تأییدشده: 0")).toBeInTheDocument();
    expect(screen.getByText("ردشده: 1")).toBeInTheDocument();
    expect(screen.getByText("تحویل‌شده: 0")).toBeInTheDocument();

    // customer total is the server value; the zeros below are REAL server zeros
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText(/جدید در 30 روز گذشته: 1/)).toBeInTheDocument();

    // low_stock: backend returned 0 → the page shows 0 truthfully
    // (titled via aria-labelledby, so the pairing is semantic, not positional)
    const inventoryValue = screen.getByText("0", {
      selector: '[aria-labelledby="inventory-title"]',
    });
    expect(inventoryValue).toBeInTheDocument();

    // the only drill-down is a REAL route (the refill queue); customers and
    // inventory have no destination pages and get NO links
    const link = screen.getByRole("link", { name: "مشاهده صف تمدید" });
    expect(link).toHaveAttribute("href", "/pharmacy/refill-requests");
    expect(screen.queryByRole("link", { name: /مشتریان/ })).toBeNull();
  });

  it("the dashboard NEVER mentions consultations (OPS-004 has not enabled them)", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.queryByText(/مشاوره/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Consultation/i)).not.toBeInTheDocument();
  });

  it("an anonymous session never shows data — an explicit signed-out state instead", () => {
    // even if a cached payload somehow exists, an anonymous session must not
    // render pharmacy data (the real hook is disabled for anonymous sessions)
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: null });

    expect(screen.getByText("کاربر ناشناس")).toBeInTheDocument();
    expect(screen.getByText(/وارد حساب کاربری خود شوید/)).toBeInTheDocument();
    expect(screen.queryByText("در انتظار رسیدگی: 2")).not.toBeInTheDocument();
  });

  it("greets with the real session identity only", () => {
    mockDashboard({ data: SERVER_DATA });

    renderWithAuth(<PharmacistDashboard />, { user: aPharmacist() });

    expect(screen.getByText(/pharmacist@e2e\.invalid/)).toBeInTheDocument();
  });
});
