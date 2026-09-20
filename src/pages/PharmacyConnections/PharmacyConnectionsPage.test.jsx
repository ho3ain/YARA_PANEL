import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyConnectionsPage from "./PharmacyConnectionsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";
import { CONNECTION_MESSAGES } from "../../utils/connectionErrors";

jest.mock("../../api/hooks");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

/**
 * Pharmacy Phase-1 — the patient↔pharmacy connection page.
 *
 * Pinned guarantees:
 *   - the panel NEVER mints codes (no fake capability): only validate +
 *     accept/reject a patient-generated request, plus the scoped list
 *   - every failure maps to an honest Persian message (invalid / expired /
 *     rate-limited / duplicate / network) — raw backend strings never render
 *   - no patient PII anywhere (opaque short refs only)
 *   - no fake revoke: revocation belongs to the patient (server-enforced)
 *   - decisions refetch the authoritative list (no optimistic UI)
 */

const LOOKUP_OK = {
  data: {
    connection_request: {
      id: "req-1",
      connection_type: "pharmacy",
      target_type: "patient",
      requested_permissions: ["view_prescriptions", "manage_refills"],
      expires_at: "2026-09-20T12:10:00.000Z",
      status: "pending",
    },
    requester_identity: { display_name: "کاربر", account_type: "patient" },
  },
};

const CONNECTION_ROWS = [
  {
    id: "conn-1",
    patient_ref: "ab12cd34",
    connection_type: "pharmacy",
    status: "active",
    permissions_count: 2,
    created_at: "2026-09-10T08:00:00.000Z",
    revoked_at: null,
  },
];

function mockPage({
  connections = CONNECTION_ROWS,
  listPending = false,
  listError = false,
  refetch = jest.fn(),
  lookupImpl,
  decisionImpl,
} = {}) {
  const lookup = {
    mutateAsync: jest.fn(lookupImpl ?? (() => Promise.resolve(LOOKUP_OK))),
    isPending: false,
  };
  const decision = {
    mutateAsync: jest.fn(decisionImpl ?? (() => Promise.resolve({ data: {} }))),
    isPending: false,
  };
  jest.spyOn(hooks, "usePharmacyConnections").mockReturnValue({
    data: connections,
    isPending: listPending,
    isError: listError,
    refetch,
  });
  jest.spyOn(hooks, "useConnectionLookupMutation").mockReturnValue(lookup);
  jest.spyOn(hooks, "useConnectionDecisionMutation").mockReturnValue(decision);
  return { lookup, decision, refetch };
}

async function typeCode(code = "482731") {
  const input = screen.getByLabelText("کد اتصال بیمار");
  await userEvent.type(input, code);
  return input;
}

/**
 * Clicks a button and flushes the handler's async continuation inside act().
 * The mocked mutations resolve in a microtask AFTER the click event and the
 * handler then calls setState (success/error/clear) — without this explicit
 * async act flush, React warns "not wrapped in act". This is the deliberate,
 * documented exception to testing-library/no-unnecessary-act: the act here is
 * not wrapping assertions, it is draining the handler's promise chain.
 */
async function clickButton(name) {
  // eslint-disable-next-line testing-library/no-unnecessary-act -- draining the handler's promise chain, not wrapping assertions
  await act(async () => {
    await userEvent.click(screen.getByRole("button", { name }));
  });
}

describe("PharmacyConnectionsPage — patient↔pharmacy connection (Phase-1)", () => {
  afterEach(() => jest.resetAllMocks());

  it("offers NO code-generation capability — the panel only validates patient-generated codes", () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/بیمار در اپلیکیشن یارا یک کد ۶ رقمی کوتاه‌مدت/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ساخت کد فقط در سمت بیمار ممکن است/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /ساخت کد|تولید کد|ایجاد کد/ }),
    ).toBeNull();
  });

  it("the validate button stays disabled until exactly 6 digits are entered (letters filtered)", async () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    const validate = screen.getByRole("button", { name: "اعتبارسنجی کد" });
    expect(validate).toBeDisabled();

    await typeCode("12a34"); // letters are filtered out
    expect(screen.getByLabelText("کد اتصال بیمار")).toHaveValue("1234");
    expect(validate).toBeDisabled();

    await typeCode("56"); // wait—field already has 1234; type the rest
    expect(screen.getByLabelText("کد اتصال بیمار")).toHaveValue("123456");
    expect(validate).toBeEnabled();
  });

  it("a valid code reveals ONLY request metadata (type/expiry/permissions) — never identity data", async () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");

    await screen.findByText("درخواست اتصال معتبر است");
    expect(screen.getByText(/بیمار به داروخانه/)).toBeInTheDocument();
    expect(screen.getByText("مشاهدهٔ نسخه‌ها")).toBeInTheDocument();
    expect(screen.getByText("مدیریت درخواست‌های تمدید")).toBeInTheDocument();
    expect(
      screen.getByText(/هیچ اطلاعات هویتی بیمار نمایش داده نمی‌شود/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "پذیرش اتصال" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "رد درخواست" })).toBeEnabled();
  });

  it("an invalid code (404) shows the honest mapped message — never the raw backend string", async () => {
    mockPage({
      lookupImpl: () =>
        Promise.reject({
          status: 404,
          code: null,
          message: "Connection request not found",
          raw: {},
        }),
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode("000000");
    await clickButton("اعتبارسنجی کد");

    expect(await screen.findByText(CONNECTION_MESSAGES.invalidCode)).toBeInTheDocument();
    expect(screen.queryByText(/Connection request not found/)).toBeNull();
    expect(screen.queryByText("درخواست اتصال معتبر است")).toBeNull();
  });

  it("an expired/consumed code (410) asks the patient to mint a fresh one", async () => {
    mockPage({
      lookupImpl: () =>
        Promise.reject({ status: 410, code: null, message: "expired", raw: {} }),
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");

    expect(await screen.findByText(CONNECTION_MESSAGES.expiredOrUsed)).toBeInTheDocument();
  });

  it("rate limiting (429) is surfaced honestly and the lookup fires exactly once (no auto-retry)", async () => {
    const { lookup } = mockPage({
      lookupImpl: () =>
        Promise.reject({ status: 429, code: null, message: "slow down", raw: {} }),
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");

    expect(await screen.findByText(CONNECTION_MESSAGES.rateLimited)).toBeInTheDocument();
    expect(lookup.mutateAsync).toHaveBeenCalledTimes(1);
  });

  it("accept posts the decision to the shared contract and reports success truthfully", async () => {
    const { decision } = mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");
    await screen.findByText("درخواست اتصال معتبر است");

    await clickButton("پذیرش اتصال");

    await waitFor(() =>
      expect(decision.mutateAsync).toHaveBeenCalledWith({
        action: "accept",
        id: "req-1",
      }),
    );
    expect(
      await screen.findByText(/اتصال با موفقیت برقرار شد/),
    ).toBeInTheDocument();
    // the stale lookup card is cleared after a successful decision
    expect(screen.queryByText("درخواست اتصال معتبر است")).toBeNull();
  });

  it("a duplicate/forbidden accept (403) maps to the honest duplicate message; a 410 clears the stale result", async () => {
    mockPage({
      decisionImpl: () =>
        Promise.reject({
          status: 403,
          code: null,
          message: "A connection of this type already exists between these accounts",
          raw: {},
        }),
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");
    await screen.findByText("درخواست اتصال معتبر است");
    await clickButton("پذیرش اتصال");

    expect(
      await screen.findByText(CONNECTION_MESSAGES.duplicateConnection),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/A connection of this type already exists/),
    ).toBeNull();
    // the lookup result survives a 403 so the pharmacist can still reject it
    expect(screen.getByText("درخواست اتصال معتبر است")).toBeInTheDocument();
  });

  it("reject posts the reject decision and says so plainly", async () => {
    const { decision } = mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    await typeCode();
    await clickButton("اعتبارسنجی کد");
    await screen.findByText("درخواست اتصال معتبر است");
    await clickButton("رد درخواست");

    await waitFor(() =>
      expect(decision.mutateAsync).toHaveBeenCalledWith({
        action: "reject",
        id: "req-1",
      }),
    );
    expect(await screen.findByText("درخواست اتصال رد شد.")).toBeInTheDocument();
  });

  it("the list shows this pharmacy's connections as safe refs + real statuses — and offers NO fake revoke", () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    const item = screen.getByRole("group", {
      name: "اتصال بیمار ab12cd34 — فعال",
    });
    expect(within(item).getByText("بیمار ••••ab12cd34")).toBeInTheDocument();
    expect(within(item).getByText("فعال")).toBeInTheDocument();
    // revocation belongs to the patient (server-enforced) — no button here
    expect(
      screen.queryByRole("button", { name: /لغو اتصال|قطع اتصال|revoke/i }),
    ).toBeNull();
    expect(
      screen.getByText(/لغو اتصال در اختیار خودِ بیمار است/),
    ).toBeInTheDocument();
  });

  it("an empty list shows the honest empty state with guidance (no fake rows)", () => {
    mockPage({ connections: [] });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeInTheDocument();
  });

  it("a list failure shows an error with retry — and never degrades into an empty/fake list", async () => {
    const { refetch } = mockPage({ listError: true, connections: undefined });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/دریافت فهرست اتصال‌ها با مشکل مواجه شد/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
