import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PharmacyConnectionsPage from "./PharmacyConnectionsPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as hooks from "../../api/hooks";
import { CONNECTION_MESSAGES } from "../../utils/connectionErrors";

jest.mock("../../api/hooks");

const aPharmacist = () => aPharmacistUser({ role: "pharmacist", permissions: [] });

/**
 * PHR Phase-4 — Connected Patients («بیماران متصل»).
 *
 * Pinned guarantees:
 *   - the panel NEVER mints codes (no fake capability): only validate +
 *     accept/reject a patient-generated request, plus the scoped list
 *   - the list is REAL server-side pagination: page/limit go to the hook,
 *     total/count/paging come from the server envelope — never invented
 *   - truthful counts and a truthful empty state per active filter
 *   - 403 (suspended/absent active membership) is an honest warning, not a
 *     retry-able generic error and never a fake empty list
 *   - no patient PII and no raw UUIDs anywhere (opaque short refs only)
 *   - no fake revoke/disconnect: revocation belongs to the patient
 *   - errors map to honest Persian messages — raw backend strings never render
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
    patient_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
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
  total,
  page = 1,
  limit = 10,
  listPending = false,
  listFetching = false,
  listError = false,
  listErrorObject = null,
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
  const rows = Array.isArray(connections) ? connections : [];
  const connectedPatients = {
    data: {
      items: rows,
      total: total ?? rows.length,
      page,
      limit,
      generated_at: "2026-09-20T10:00:00.000Z",
    },
    isPending: listPending,
    isFetching: listFetching,
    isError: listError,
    error: listErrorObject,
    refetch,
  };
  jest.spyOn(hooks, "useConnectedPatients").mockReturnValue(connectedPatients);
  jest.spyOn(hooks, "useConnectionLookupMutation").mockReturnValue(lookup);
  jest.spyOn(hooks, "useConnectionDecisionMutation").mockReturnValue(decision);
  return { lookup, decision, refetch, connectedPatients };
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

function lastHookArgs() {
  const calls = hooks.useConnectedPatients.mock.calls;
  return calls[calls.length - 1][0];
}

describe("PharmacyConnectionsPage — Connected Patients (PHR Phase-4)", () => {
  afterEach(() => jest.resetAllMocks());

  it("is titled Connected Patients and states the concept boundary (no CRM wording, no code minting)", () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(screen.getByText("بیماران متصل")).toBeInTheDocument();
    expect(
      screen.getByText(/بیمار در اپلیکیشن یارا یک کد ۶ رقمی کوتاه‌مدت/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ساخت کد فقط در سمت بیمار ممکن است/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/نه یک سیستم مدیریت مشتری/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/مشتریان داروخانه/)).toBeNull();
    expect(
      screen.queryByRole("button", { name: /ساخت کد|تولید کد|ایجاد کد/ }),
    ).toBeNull();
  });

  it("asks the server for the initial page with real pagination params", () => {
    mockPage();
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(lastHookArgs()).toEqual({ status: "ALL", page: 1, limit: 10 });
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

  it("a duplicate/forbidden accept (403) maps to the honest duplicate message; the stale result survives", async () => {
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

  it("the list shows safe refs + real statuses, a truthful server count, and NO raw UUIDs / NO fake revoke", () => {
    mockPage({ total: 23 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    const item = screen.getByRole("group", {
      name: "اتصال بیمار ab12cd34 — فعال",
    });
    expect(within(item).getByText("بیمار ••••ab12cd34")).toBeInTheDocument();
    expect(within(item).getByText("فعال")).toBeInTheDocument();

    // truthful count straight from the server envelope (23 → «۲۳ بیمار»)
    expect(screen.getByText("۲۳ بیمار")).toBeInTheDocument();

    // no raw UUIDs anywhere in the rendered page
    const bodyText = document.body.textContent;
    expect(bodyText).not.toContain("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    expect(bodyText).not.toContain("conn-1");

    // revocation belongs to the patient (server-enforced) — no button here
    expect(
      screen.queryByRole("button", { name: /لغو اتصال|قطع اتصال|revoke|disconnect/i }),
    ).toBeNull();
    expect(
      screen.getByText(/لغو اتصال در اختیار خودِ بیمار است/),
    ).toBeInTheDocument();
  });

  it("paginates server-side: page 2 is requested from the server, not sliced client-side", async () => {
    mockPage({ total: 23 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    const nav = screen.getByRole("navigation", {
      name: "صفحه‌بندی بیماران متصل",
    });
    expect(within(nav).getByText("صفحهٔ ۱ از ۳")).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "قبلی" })).toBeDisabled();

    await clickButton("بعدی");

    expect(lastHookArgs()).toEqual({ status: "ALL", page: 2, limit: 10 });
  });

  it("hides pagination entirely when the server total fits one page (no decorative controls)", () => {
    mockPage({ total: 1 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.queryByRole("navigation", { name: "صفحه‌بندی بیماران متصل" }),
    ).toBeNull();
  });

  it("the status filter goes to the server with a truthful filtered count label", async () => {
    mockPage({ total: 4 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    // MUI Select is a combobox + popover listbox (not a native <select>),
    // so drive it the way a user does: open, then pick the option.
    await userEvent.click(screen.getByLabelText("فیلتر وضعیت اتصال"));
    await userEvent.click(await screen.findByRole("option", { name: "لغوشده" }));

    expect(lastHookArgs()).toEqual({ status: "revoked", page: 1, limit: 10 });
    expect(screen.getByText("۴ اتصال لغوشده")).toBeInTheDocument();
  });

  it("an empty result shows the honest empty state with guidance (no fake rows)", () => {
    mockPage({ connections: [], total: 0 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeInTheDocument();
  });

  it("a 403 (suspended/absent active membership) is an honest server-enforced warning — no retry, no fake list", () => {
    mockPage({
      listError: true,
      listErrorObject: { status: 403 },
      connections: [],
      total: 0,
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/عضویت شما در این داروخانه دسترسی فعال به فهرست بیماران متصل ندارد/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تلاش دوباره" })).toBeNull();
    expect(
      screen.queryByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeNull();
  });

  it("a list failure shows an error with retry — and never degrades into an empty/fake list", async () => {
    const { refetch } = mockPage({
      listError: true,
      listErrorObject: { status: 500 },
      connections: undefined,
      total: 0,
    });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(
      screen.getByText(/دریافت فهرست بیماران متصل با مشکل مواجه شد/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows explicit loading skeletons while the server data is pending (no premature empty state)", () => {
    mockPage({ listPending: true, connections: [], total: 0 });
    renderWithAuth(<PharmacyConnectionsPage />, { user: aPharmacist() });

    expect(screen.getByLabelText("بیماران متصل به این داروخانه")).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "در حال بارگذاری بیماران متصل" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(
      screen.queryByText(/هنوز هیچ بیماری به این داروخانه متصل نشده است/),
    ).toBeNull();
  });
});
