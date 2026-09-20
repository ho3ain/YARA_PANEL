import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CreatePrescriptionPage from "./PrescriptionCreatePage";
import * as hooks from "../../api/hooks";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

/**
 * ثبت نسخه — Phase-2 pins (PHR-003, task §14–§24, TRUTH-005).
 *
 * The medication picker is stubbed at its component seam (it has its own
 * coverage for the `q`-parameter contract); everything else — connection-based
 * patient selection, field-level validation, the DTO payload, the domain
 * duplicate rule, the interaction-check truthfulness states and the
 * double-submit protection — runs the REAL page logic.
 */
jest.mock("../../api/hooks");

jest.mock("../../components/medications/MedicationSelector", () => ({
  __esModule: true,
  default: ({ onChange, error }) => (
    <div>
      <button
        type="button"
        onClick={() => onChange({ medication_id: "m1", name: "متفورمین ۵۰۰" })}
      >
        انتخاب دارو
      </button>
      {error ? <span>{error}</span> : null}
    </div>
  ),
}));

const ACTIVE_CONNECTIONS = [
  {
    id: "conn-1",
    patient_id: "p-1",
    patient_ref: "abcd1234",
    connection_type: "pharmacy",
    status: "active",
    permissions_count: 2,
  },
];

function mockHooks({
  connections,
  create,
  check,
} = {}) {
  const refetch = jest.fn();
  jest.spyOn(hooks, "usePharmacyConnections").mockReturnValue({
    data: ACTIVE_CONNECTIONS,
    isPending: false,
    isError: false,
    refetch,
    ...connections,
  });

  const mutateAsync = jest
    .fn()
    .mockResolvedValue({ data: { prescription_id: "rx-1", status: "PENDING" } });
  jest.spyOn(hooks, "useCreatePrescriptionMutation").mockReturnValue({
    mutateAsync,
    isPending: false,
    ...create,
  });

  jest.spyOn(hooks, "useMedicationInteractionCheck").mockReturnValue({
    isPending: false,
    isFetching: false,
    isError: false,
    data: { state: "ok", interactions: [] },
    ...check,
  });

  return { mutateAsync, refetch };
}

function renderPage() {
  return renderWithAuth(<CreatePrescriptionPage />, {
    user: aPharmacistUser(),
    route: "/pharmacy/prescriptions/create",
  });
}

async function selectConnectedPatient() {
  const select = screen.getByRole("combobox", { name: /بیمار/ });
  // eslint-disable-next-line testing-library/no-unnecessary-act -- MUI Select opens its menu asynchronously
  await act(async () => {
    userEvent.click(select);
  });
  const option = await screen.findByRole("option", {
    name: /بیمار با شناسهٔ اتصال abcd1234/,
  });
  // eslint-disable-next-line testing-library/no-unnecessary-act -- selection dispatches state updates
  await act(async () => {
    userEvent.click(option);
  });
}

async function fillValidItem(row = 0) {
  const rowEl = screen.getByTestId(`item-row-${row}`);
  const buttons = within(rowEl).getAllByText("انتخاب دارو");
  // eslint-disable-next-line testing-library/no-unnecessary-act -- medication select triggers state + query updates
  await act(async () => {
    userEvent.click(buttons[0]);
  });
  const dosage = within(rowEl).getByLabelText(/دوز/);
  const quantity = within(rowEl).getByLabelText(/مقدار داروی ردیف/);
  // eslint-disable-next-line testing-library/no-unnecessary-act -- controlled inputs dispatch state updates
  await act(async () => {
    userEvent.type(dosage, "1 tab");
    userEvent.type(quantity, "30");
  });
}

describe("CreatePrescriptionPage (Phase-2 — connection-gated, truthful)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("offers NO free-text patient identity input — the patient comes only from ACTIVE connections", async () => {
    mockHooks();
    renderPage();

    // The old page had a raw "Patient ID" TextField; that capability is gone.
    expect(screen.queryByLabelText(/Patient ID/i)).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(/شناسه بیمار/i),
    ).not.toBeInTheDocument();

    // The only patient affordance is the connections-backed select, and its
    // only option is the connected patient (safe ref label — no PII).
    const select = screen.getByRole("combobox", { name: /بیمار/ });
    // eslint-disable-next-line testing-library/no-unnecessary-act -- MUI Select opens its menu asynchronously
    await act(async () => {
      userEvent.click(select);
    });
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("abcd1234");
  });

  it("with zero active connections the form says so honestly and links to the connections page — no hidden patient entry", () => {
    mockHooks({ connections: { data: [] } });
    renderPage();

    expect(
      screen.getByText(/هیچ بیمار متصلی با وضعیت فعال وجود ندارد/),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /بیمار/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("a failed connections fetch blocks creation honestly (with retry) instead of silently allowing any patient", async () => {
    const { refetch } = mockHooks({
      connections: { isError: true, data: undefined },
    });
    renderPage();

    expect(
      screen.getByText(/دریافت فهرست بیماران متصل ناموفق بود/),
    ).toBeInTheDocument();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- retry triggers a refetch
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    });
    expect(refetch).toHaveBeenCalled();
  });

  it("an empty submit produces field-level Persian errors and NEVER reaches the API", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- submit runs async validation
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "ثبت نسخه" }));
    });

    expect(
      screen.getByText("بیمار را از فهرست اتصالات فعال انتخاب کنید."),
    ).toBeInTheDocument();
    expect(screen.getByText("دارو را انتخاب کنید.")).toBeInTheDocument();
    expect(screen.getByText("دوز را وارد کنید.")).toBeInTheDocument();
    expect(
      screen.getByText("مقدار باید یک عدد صحیح مثبت باشد."),
    ).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("a valid submit sends the real DTO payload: snake_case fields, integer quantity, idempotency key", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- submit dispatches the mutation
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "ثبت نسخه" }));
    });

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    const payload = mutateAsync.mock.calls[0][0];
    expect(payload).toEqual(
      expect.objectContaining({
        patient_id: "p-1",
        prescription_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        idempotency_key: expect.any(String),
        items: [
          expect.objectContaining({
            medication_id: "m1",
            quantity: 30,
            dosage: "1 tab",
          }),
        ],
      }),
    );
    // No invented schedule fields (they have no columns server-side).
    expect(payload.items[0]).not.toHaveProperty("frequency_per_day");
    expect(payload.items[0]).not.toHaveProperty("suggested_times");
  });

  it("the domain duplicate rule is enforced up front: the same medication twice is a field error, not a 400 surprise", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem(0);

    // eslint-disable-next-line testing-library/no-unnecessary-act -- adds a row
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "افزودن دارو" }));
    });
    await fillValidItem(1);

    // eslint-disable-next-line testing-library/no-unnecessary-act -- submit runs validation
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "ثبت نسخه" }));
    });

    expect(
      screen.getByText("این دارو قبلاً در همین نسخه اضافه شده است."),
    ).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("a 404 PATIENT_NOT_CONNECTABLE answer lands on the patient field and refreshes the connections list", async () => {
    const { mutateAsync, refetch } = mockHooks();
    mutateAsync.mockRejectedValue({
      code: "PATIENT_NOT_CONNECTABLE",
      status: 404,
      message: "Patient not found",
    });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- submit dispatches the mutation
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "ثبت نسخه" }));
    });

    expect(
      await screen.findByText(
        /بیمار انتخاب‌شده اتصال فعالی با این داروخانه ندارد/,
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(refetch).toHaveBeenCalled());
  });

  it("interaction check: real severities are shown with their real labels", async () => {
    mockHooks({
      check: {
        data: {
          state: "ok",
          interactions: [
            {
              id: "i1",
              severity: "HIGH",
              description: "خطر خونریزی",
              medication_a_id: "m1",
              medication_b_id: "mx",
              medication_a_name: "وارفارین",
              medication_b_name: "آسپرین",
            },
          ],
        },
      },
    });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    expect(await screen.findByText("تداخل دارویی شناسایی شد")).toBeInTheDocument();
    expect(screen.getByText("شدت: شدید")).toBeInTheDocument();
    expect(screen.getByText(/وارفارین/)).toBeInTheDocument();
  });

  it("interaction check: a FAILED check is honestly unavailable — never disguised as «no interaction» (TRUTH-005)", async () => {
    mockHooks({ check: { isError: true, data: undefined } });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    expect(
      await screen.findByText("بررسی تداخل در دسترس نیست."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/تداخلی شناسایی نشد/),
    ).not.toBeInTheDocument();
  });

  it("interaction check: an empty REAL result says what was actually checked (patient's active medications)", async () => {
    mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    expect(
      await screen.findByText(
        "تداخلی شناسایی نشد (بر پایهٔ داروهای فعال ثبت‌شدهٔ بیمار).",
      ),
    ).toBeInTheDocument();
  });

  it("while the create mutation is in flight the submit button is disabled (double-submit protection)", () => {
    mockHooks({ create: { isPending: true } });
    renderPage();

    const submit = screen.getByRole("button", { name: "در حال ثبت…" });
    expect(submit).toBeDisabled();
  });
});
