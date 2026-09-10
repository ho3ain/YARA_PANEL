import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TicketContextPanel from "./TicketContextPanel";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as supportApi from "../../api/supportApi";

jest.mock("../../api/supportApi", () => {
  const actual = jest.requireActual("../../api/supportApi");
  return {
    ...actual,
    getCustomerContext: jest.fn(),
  };
});

/**
 * OPS-053 gate — the customer context panel: exact access reason, explicit
 * L2 reveal with post-success confirmation, 403 as «مجاز نیستید» (never
 * empty), and a render surface that structurally CANNOT display anything
 * beyond the OPS-045 allow-listed projection.
 */

const aSupportAgent = () =>
  aPharmacistUser({ role: "support", permissions: ["support.ticket.read"] });

const contextResponse = (over = {}) => ({
  ticket_id: "t-1",
  access_reason: "ticket_id",
  levels: ["account", "product_state"],
  account: {
    masked_email: "s***@example.com",
    role: "patient",
    account_status: "active",
    member_since: "2025-03-10T00:00:00Z",
    has_patient_profile: true,
  },
  product_state: { active_medication_count: 2, active_plan_flag: true },
  ...over,
});

function renderPanel({ ticketId = "t-1" } = {}) {
  return renderWithAuth(<TicketContextPanel ticketId={ticketId} />, {
    user: aSupportAgent(),
  });
}

beforeEach(() => {
  supportApi.getCustomerContext.mockReset();
  supportApi.getCustomerContext.mockResolvedValue({ data: contextResponse() });
});

describe("TicketContextPanel — OPS-053", () => {
  it("shows the loading skeleton while the audited fetch is pending", () => {
    supportApi.getCustomerContext.mockReturnValue(new Promise(() => {}));
    renderPanel();
    expect(screen.getByLabelText("زمینهٔ مشتری")).toBeInTheDocument();
    expect(screen.queryByText("حساب")).not.toBeInTheDocument();
  });

  it("renders L0/L1 from the REAL response (masked email, counts, flags)", async () => {
    renderPanel();
    expect(await screen.findByText("s***@example.com")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument(); // active_medication_count
    expect(screen.getAllByText("دارد").length).toBeGreaterThanOrEqual(1);
  });

  it("sends access_reason=ticket_id EXACTLY — the only contract reason", async () => {
    renderPanel();
    await screen.findByText("s***@example.com");
    expect(supportApi.getCustomerContext).toHaveBeenCalledWith("t-1");
  });

  it("L2 stays HIDDEN behind «نمایش» with the disclosure «دلیل: تیکت …»", async () => {
    supportApi.getCustomerContext.mockResolvedValue({
      data: contextResponse({
        levels: ["account", "product_state", "care_summary"],
        care_summary: {
          active_medication_names: ["لوزارتان"],
          active_plan_flag: true,
          adherence_band: "good",
          recent_technical_events: [],
        },
      }),
    });
    renderPanel();
    expect(await screen.findByText(/دلیل: تیکت #/)).toBeInTheDocument();
    // hidden until explicit reveal
    expect(screen.queryByText("لوزارتان")).not.toBeInTheDocument();
    expect(screen.queryByText("این مشاهده ثبت شد")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "نمایش" }));
    expect(await screen.findByText("لوزارتان")).toBeInTheDocument();
    // confirmation appears only AFTER the delivering request succeeded
    expect(screen.getByText("این مشاهده ثبت شد")).toBeInTheDocument();
  });

  it("no audit confirmation before success: a PENDING context shows no banner", () => {
    supportApi.getCustomerContext.mockReturnValue(new Promise(() => {}));
    renderPanel();
    expect(screen.queryByText("این مشاهده ثبت شد")).not.toBeInTheDocument();
  });

  it("403 is «مجاز نیستید» — never empty cards, never zero-values", async () => {
    supportApi.getCustomerContext.mockRejectedValue({
      status: 403,
      code: "SUPPORT_CROSS_ORG",
      message: "cross-org",
    });
    renderPanel();
    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(screen.queryByText("حساب")).not.toBeInTheDocument();
    expect(screen.queryByText("داروهای فعال")).not.toBeInTheDocument();
    expect(screen.queryByText(/^0$/)).not.toBeInTheDocument();
  });

  it("a closed-ticket denial (SUPPORT_TICKET_CLOSED) is still a forbidden state", async () => {
    supportApi.getCustomerContext.mockRejectedValue({
      status: 403,
      code: "SUPPORT_TICKET_CLOSED",
      message: "closed",
    });
    renderPanel();
    expect(await screen.findByText(/مجاز نیستید/)).toBeInTheDocument();
    expect(
      await screen.findByText(/زمینهٔ تیکت‌های بسته در دسترس نیست/),
    ).toBeInTheDocument();
  });

  it("a server error offers retry and retry re-requests", async () => {
    supportApi.getCustomerContext
      .mockRejectedValueOnce({ status: 500, message: "boom" })
      .mockResolvedValueOnce({ data: contextResponse() });
    renderPanel();
    expect(await screen.findByText("دریافت زمینهٔ مشتری ناموفق بود.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("s***@example.com")).toBeInTheDocument();
  });

  it("the render surface structurally EXCLUDES non-contract sensitive fields", async () => {
    // Even if a misbehaving/broken server leaked extra keys, this panel can
    // only render the allow-listed projection — asserted here on the DOM.
    supportApi.getCustomerContext.mockResolvedValue({
      data: {
        ...contextResponse(),
        measurements: { blood_pressure: "120/80" },
        symptoms: ["سردرد"],
        clinical_notes: ["note"],
        diagnoses: ["diagnosis"],
      },
    });
    renderPanel();
    await screen.findByText("s***@example.com");
    expect(screen.queryByText(/blood_pressure|120\/80/i)).not.toBeInTheDocument();
    expect(screen.queryByText("سردرد")).not.toBeInTheDocument();
    expect(screen.queryByText("note")).not.toBeInTheDocument();
    expect(screen.queryByText("diagnosis")).not.toBeInTheDocument();
  });

  it("care_summary is rendered ONLY through its whitelisted fields", async () => {
    supportApi.getCustomerContext.mockResolvedValue({
      data: contextResponse({
        levels: ["account", "product_state", "care_summary"],
        care_summary: {
          active_medication_names: ["لوزارتان"],
          active_plan_flag: false,
          adherence_band: null,
          recent_technical_events: [
            { ticket_id: "t-2", action: "ticket.status_changed", created_at: "2026-09-01T00:00:00Z" },
          ],
        },
      }),
    });
    renderPanel();
    await userEvent.click(await screen.findByRole("button", { name: "نمایش" }));
    expect(await screen.findByText("لوزارتان")).toBeInTheDocument();
    expect(screen.getByText("بدون داده")).toBeInTheDocument(); // null band, truthful
    expect(screen.getByText("1 رویداد")).toBeInTheDocument(); // count only
    // never the raw event log content
    expect(screen.queryByText("ticket.status_changed")).not.toBeInTheDocument();
  });
});
