import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CreatePrescriptionPage from "./PrescriptionCreatePage";
import * as hooks from "../../api/hooks";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import { draftKey } from "../../utils/prescriptionDraft";

/**
 * ثبت نسخه — QUICK PRESCRIPTION pins.
 *
 * دو لایه پین:
 *  (۱) پین‌های قبلی Phase-2 که باید دست‌نخورده بمانند: انتخاب بیمار فقط از
 *      اتصالات فعال، اعتبارسنجی درون‌خطی، payload واقعی DTO، قاعدهٔ داروی
 *      تکراری، صداقت بررسی تداخل و محافظت از ثبت دوباره.
 *  (۲) پین‌های جدید بهره‌وری: منابع «شروع با» فقط کپی می‌کنند (هرگز ثبت
 *      نمی‌کنند)، پیش‌نویس محلی کلید‌خورده به کاربر+بیمار است و بعد از ثبت
 *      موفق پاک می‌شود، مقادیر قبلی با واژگان خنثا و اقدام صریح کپی می‌شوند،
 *      و هیچ واژگان بالینی/توصیه‌ای در صفحه وجود ندارد.
 *
 * The medication picker is stubbed at its component seam (it has its own
 * coverage); everything else runs the REAL page logic.
 */
jest.mock("../../api/hooks");

jest.mock("../../components/medications/MedicationSelector", () => ({
  __esModule: true,
  default: ({ value, onChange, error }) => (
    <div>
      <button
        type="button"
        onClick={() => onChange({ medication_id: "m1", name: "متفورمین ۵۰۰" })}
      >
        انتخاب دارو
      </button>
      {value?.name ? <span data-testid="selector-value">{value.name}</span> : null}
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

const SECOND_CONNECTION = {
  id: "conn-2",
  patient_id: "p-2",
  patient_ref: "wxyz9876",
  connection_type: "pharmacy",
  status: "active",
  permissions_count: 2,
};

const TEMPLATES = [
  {
    template_id: "t-1",
    name: "قالب روتین قند",
    is_favorite: true,
    use_count: 3,
    items: [
      {
        medication_id: "m1",
        medication_name: "متفورمین ۵۰۰",
        dosage: "1 tab",
        quantity: 30,
        duration: "30 روز",
        instructions: "بعد از غذا",
      },
      {
        medication_id: "m2",
        medication_name: "آملودیپین ۵",
        dosage: "1 tab",
        quantity: 30,
        duration: "",
        instructions: "",
      },
    ],
  },
];

const HISTORY = [
  {
    prescription_id: "rx-9",
    patient_id: "p-1",
    patient_ref: "abcd1234",
    status: "PENDING",
    prescription_date: "2026-09-01",
    created_at: "2026-09-01T10:00:00.000Z",
    notes: "یادداشت نسخهٔ قبلی",
    items: [
      {
        medication_id: "m1",
        medication_name: "متفورمین ۵۰۰",
        dosage: "2 tabs",
        quantity: 60,
        duration: "14 روز",
        instructions: "شب",
      },
    ],
  },
];

const FAVORITES = [
  { medication_id: "m3", medication_name: "آسپرین ۸۰", position: 1 },
];

function mockHooks({ connections, create, check, history, templates, favorites } = {}) {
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

  // QUICK PRESCRIPTION seams — all patient-scoped/actor-scoped server data.
  jest.spyOn(hooks, "usePatientPrescriptionHistory").mockReturnValue({
    data: HISTORY,
    isPending: false,
    isError: false,
    refetch,
    ...history,
  });
  jest.spyOn(hooks, "usePrescriptionTemplates").mockReturnValue({
    data: TEMPLATES,
    isPending: false,
    isError: false,
    refetch,
    ...templates,
  });
  jest.spyOn(hooks, "useFavoriteMedications").mockReturnValue({
    data: FAVORITES,
    isPending: false,
    isError: false,
    refetch,
    ...favorites,
  });

  const templateMutations = { mutate: jest.fn(), mutateAsync: jest.fn().mockResolvedValue({ data: {} }), isPending: false };
  jest.spyOn(hooks, "useSetPrescriptionTemplateFavorite").mockReturnValue({ ...templateMutations });
  jest.spyOn(hooks, "useMarkPrescriptionTemplateUsed").mockReturnValue({ ...templateMutations });
  jest.spyOn(hooks, "useAddFavoriteMedication").mockReturnValue({ ...templateMutations });
  jest.spyOn(hooks, "useRemoveFavoriteMedication").mockReturnValue({ ...templateMutations });

  const createTemplate = jest.fn().mockResolvedValue({ data: { template_id: "t-9" } });
  jest.spyOn(hooks, "useCreatePrescriptionTemplate").mockReturnValue({
    mutateAsync: createTemplate,
    isPending: false,
  });

  return { mutateAsync, refetch, createTemplate };
}

function renderPage() {
  return renderWithAuth(<CreatePrescriptionPage />, {
    user: aPharmacistUser(),
    route: "/pharmacy/prescriptions/create",
  });
}

async function selectConnectedPatient(refLabel = "abcd1234") {
  const select = screen.getByRole("combobox", { name: /بیمار/ });
  // eslint-disable-next-line testing-library/no-unnecessary-act -- MUI Select opens its menu asynchronously
  await act(async () => {
    userEvent.click(select);
  });
  const option = await screen.findByRole("option", {
    name: new RegExp(`بیمار با شناسهٔ اتصال ${refLabel}`),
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

/** The new two-step submit: review, then confirm. */
async function reviewAndSubmit() {
  // eslint-disable-next-line testing-library/no-unnecessary-act -- validation + step change
  await act(async () => {
    userEvent.click(screen.getByTestId("go-to-review"));
  });
  // eslint-disable-next-line testing-library/no-unnecessary-act -- dispatches the create mutation
  await act(async () => {
    userEvent.click(await screen.findByTestId("review-submit"));
  });
}

const USER_ID = aPharmacistUser().user_id;

describe("CreatePrescriptionPage — Phase-2 pins (preserved)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    window.localStorage.clear();
  });

  it("offers NO free-text patient identity input — the patient comes only from ACTIVE connections", async () => {
    mockHooks();
    renderPage();

    expect(screen.queryByLabelText(/Patient ID/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/شناسه بیمار/i)).not.toBeInTheDocument();

    const select = screen.getByRole("combobox", { name: /بیمار/ });
    // eslint-disable-next-line testing-library/no-unnecessary-act -- MUI Select opens its menu asynchronously
    await act(async () => {
      userEvent.click(select);
    });
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("abcd1234");
  });

  it("with zero active connections the form says so honestly and links to the connections page", () => {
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

  it("a failed connections fetch blocks creation honestly (with retry)", async () => {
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

    // eslint-disable-next-line testing-library/no-unnecessary-act -- validation runs synchronously
    await act(async () => {
      userEvent.click(screen.getByTestId("go-to-review"));
    });

    expect(
      screen.getByText("بیمار را از فهرست اتصالات فعال انتخاب کنید."),
    ).toBeInTheDocument();
    expect(screen.getByText("دارو را انتخاب کنید.")).toBeInTheDocument();
    expect(screen.getByText("دوز را وارد کنید.")).toBeInTheDocument();
    expect(
      screen.getByText("مقدار باید یک عدد صحیح مثبت باشد."),
    ).toBeInTheDocument();
    // Validation failure never advances to the review step.
    expect(screen.queryByTestId("prescription-review")).not.toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("a valid submit sends the real DTO payload through the review step", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();
    await reviewAndSubmit();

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
    expect(payload.items[0]).not.toHaveProperty("frequency_per_day");
    expect(payload.items[0]).not.toHaveProperty("suggested_times");
    expect(payload.items[0]).not.toHaveProperty("duration_days");
  });

  it("the domain duplicate rule is enforced up front: the same medication twice is a field error", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem(0);

    // eslint-disable-next-line testing-library/no-unnecessary-act -- adds a row
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "افزودن دارو" }));
    });
    await fillValidItem(1);

    // eslint-disable-next-line testing-library/no-unnecessary-act -- validation runs synchronously
    await act(async () => {
      userEvent.click(screen.getByTestId("go-to-review"));
    });

    expect(
      screen.getByText("این دارو قبلاً در همین نسخه اضافه شده است."),
    ).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("a 404 PATIENT_NOT_CONNECTABLE answer lands on the patient field and refreshes connections", async () => {
    const { mutateAsync, refetch } = mockHooks();
    mutateAsync.mockRejectedValue({
      code: "PATIENT_NOT_CONNECTABLE",
      status: 404,
      message: "Patient not found",
    });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();
    await reviewAndSubmit();

    expect(
      await screen.findByText(/بیمار انتخاب‌شده اتصال فعالی با این داروخانه ندارد/),
    ).toBeInTheDocument();
    await waitFor(() => expect(refetch).toHaveBeenCalled());
    // The failure returns the pharmacist to the form (never a dead end).
    expect(screen.queryByTestId("prescription-review")).not.toBeInTheDocument();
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

  it("interaction check: a FAILED check is honestly unavailable — never «no interaction»", async () => {
    mockHooks({ check: { isError: true, data: undefined } });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    expect(await screen.findByText("بررسی تداخل در دسترس نیست.")).toBeInTheDocument();
    expect(screen.queryByText(/تداخلی شناسایی نشد/)).not.toBeInTheDocument();
  });

  it("interaction check: an empty REAL result says what was actually checked", async () => {
    mockHooks();
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();

    expect(
      await screen.findByText("تداخلی شناسایی نشد (بر پایهٔ داروهای فعال ثبت‌شدهٔ بیمار)."),
    ).toBeInTheDocument();
  });

  it("while the create mutation is in flight the primary action is disabled (double-submit protection)", () => {
    mockHooks({ create: { isPending: true } });
    renderPage();

    expect(screen.getByTestId("go-to-review")).toBeDisabled();
  });
});

describe("CreatePrescriptionPage — QUICK PRECISION flow (§12–§26)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    window.localStorage.clear();
  });

  it("offers the four starting points, and templates are available before a patient is chosen", () => {
    mockHooks();
    renderPage();

    expect(screen.getByTestId("start-with-panel")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /قالب‌ها/ })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /نسخه‌های قبلی این بیمار/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /داروهای اخیر و علاقه‌مندی‌ها/ }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("start-blank-button")).toBeInTheDocument();
    // Patient-independent source: visible with no patient selected yet.
    expect(screen.getByTestId("template-source-t-1")).toBeInTheDocument();
  });

  it("applying a template COPIES its lines into the draft and never submits anything", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();
    await selectConnectedPatient();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- copy action
    await act(async () => {
      userEvent.click(
        within(screen.getByTestId("template-source-t-1")).getByRole("button", {
          name: "استفاده",
        }),
      );
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(screen.getByTestId("item-row-0")).toBeInTheDocument();
    expect(screen.getByTestId("item-row-1")).toBeInTheDocument();
    // Copied values land in the persisted fields only.
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("1 tab");
    expect(
      within(screen.getByTestId("item-row-0")).getByLabelText(/مقدار داروی ردیف/),
    ).toHaveValue(30);
    expect(
      within(screen.getByTestId("item-row-0")).getByLabelText(/مدت مصرف/),
    ).toHaveValue("30 روز");
    // The status region announces the copy (neutral, factual wording).
    expect(screen.getByTestId("rx-status-region")).toHaveTextContent(
      /۲ دارو از «قالب روتین قند» در پیش‌نویس کپی شد/,
    );
  });

  it("a template preview shows the lines before the pharmacist commits to them", async () => {
    mockHooks();
    renderPage();

    const card = screen.getByTestId("template-source-t-1");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- toggles a collapse
    await act(async () => {
      userEvent.click(within(card).getByRole("button", { name: /پیش‌نمایش قالب روتین قند/ }));
    });

    expect(await within(card).findByText(/آملودیپین ۵/)).toBeInTheDocument();
  });

  it("re-using a previous prescription says plainly that the submitted one is unchanged", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();
    await selectConnectedPatient();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- tab switch
    await act(async () => {
      userEvent.click(screen.getByRole("tab", { name: /نسخه‌های قبلی این بیمار/ }));
    });

    const row = await screen.findByTestId("history-row-rx-9");
    expect(row).toBeInTheDocument();
    expect(
      screen.getByText(/نسخه‌های ثبت‌شده تغییرناپذیرند؛ «استفادهٔ مجدد» فقط یک پیش‌نویس جدید می‌سازد/),
    ).toBeInTheDocument();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- copy action
    await act(async () => {
      userEvent.click(within(row).getByRole("button", { name: "استفادهٔ مجدد" }));
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("2 tabs");
  });

  it("recent medications and favorites append ONE line without touching the others", async () => {
    mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem(0);

    // eslint-disable-next-line testing-library/no-unnecessary-act -- tab switch
    await act(async () => {
      userEvent.click(
        screen.getByRole("tab", { name: /داروهای اخیر و علاقه‌مندی‌ها/ }),
      );
    });

    const favorite = await screen.findByTestId("favorite-medication-m3");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- appends a line
    await act(async () => {
      userEvent.click(favorite);
    });

    // Row 0 kept its own values; the favorite landed in a separate row.
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("1 tab");
    expect(screen.getByTestId("item-row-1")).toBeInTheDocument();
    expect(screen.getByTestId("rx-status-region")).toHaveTextContent(
      /«آسپرین ۸۰» به نسخه اضافه شد/,
    );
  });

  it("the recent list is patient-scoped history only — labelled as such, never as advice", async () => {
    mockHooks();
    renderPage();
    await selectConnectedPatient();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- tab switch
    await act(async () => {
      userEvent.click(
        screen.getByRole("tab", { name: /داروهای اخیر و علاقه‌مندی‌ها/ }),
      );
    });

    expect(
      await screen.findByText("اخیراً برای این بیمار ثبت شده"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("recent-medication-m1")).toBeInTheDocument();
    expect(screen.queryByText(/توصیه/)).not.toBeInTheDocument();
    expect(screen.queryByText(/پیشنهاد می‌شود/)).not.toBeInTheDocument();
  });

  it("§20 previous values use neutral wording and copy only on an explicit action", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem(0);

    const hints = await screen.findByTestId("previous-value-hints");
    expect(hints).toHaveTextContent(/قبلاً برای این بیمار ثبت شده/);
    expect(hints).toHaveTextContent(/تصمیم با شماست/);

    // Nothing was pre-filled by the hint itself.
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("1 tab");

    // eslint-disable-next-line testing-library/no-unnecessary-act -- explicit copy
    await act(async () => {
      userEvent.click(within(hints).getByRole("button", { name: /کپی مقادیر/ }));
    });

    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("2 tabs");
    expect(
      within(screen.getByTestId("item-row-0")).getByLabelText(/مقدار داروی ردیف/),
    ).toHaveValue(60);
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("a copied source is de-duplicated up front and the drop is announced", async () => {
    mockHooks({
      templates: {
        data: [
          {
            template_id: "t-dup",
            name: "قالب با تکرار",
            is_favorite: false,
            use_count: 0,
            items: [
              { medication_id: "m1", medication_name: "متفورمین ۵۰۰", dosage: "1 tab", quantity: 30 },
              { medication_id: "m1", medication_name: "متفورمین ۵۰۰", dosage: "2 tab", quantity: 60 },
            ],
          },
        ],
      },
    });
    renderPage();
    await selectConnectedPatient();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- copy action
    await act(async () => {
      userEvent.click(
        within(screen.getByTestId("template-source-t-dup")).getByRole("button", {
          name: "استفاده",
        }),
      );
    });

    expect(screen.getByTestId("item-row-0")).toBeInTheDocument();
    expect(screen.queryByTestId("item-row-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("rx-status-region")).toHaveTextContent(
      /۱ داروی تکراری حذف شد/,
    );
  });

  it("autosaves a LOCAL draft keyed to user+patient and never sends it to the backend", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem(0);

    const key = draftKey(USER_ID, "p-1");
    await waitFor(() => expect(window.localStorage.getItem(key)).toBeTruthy(), {
      timeout: 3000,
    });

    const stored = JSON.parse(window.localStorage.getItem(key));
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0]).toEqual(
      expect.objectContaining({ medicationId: "m1", dosage: "1 tab", quantity: "30" }),
    );
    // The draft is local-only: no create/submit happened.
    expect(mutateAsync).not.toHaveBeenCalled();
    // The UI labels the storage honestly.
    expect(await screen.findByTestId("draft-saved-at")).toHaveTextContent(
      /ذخیرهٔ محلی در این مرورگر/,
    );
  });

  it("restores a saved draft for the same patient and says where it came from", async () => {
    mockHooks();
    window.localStorage.setItem(
      draftKey(USER_ID, "p-1"),
      JSON.stringify({
        version: 1,
        savedAt: Date.now(),
        source: "manual",
        notes: "یادداشت پیش‌نویس",
        prescriptionDate: "2026-09-20",
        doctorName: "",
        doctorLicense: "",
        items: [
          {
            medicationId: "m1",
            medicationName: "متفورمین ۵۰۰",
            dosage: "3 tabs",
            quantity: "90",
            duration: "",
            instructions: "",
          },
        ],
      }),
    );
    renderPage();

    await selectConnectedPatient();

    expect(await screen.findByTestId("draft-restored-notice")).toHaveTextContent(
      /ذخیرهٔ محلی در این مرورگر/,
    );
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue(
      "3 tabs",
    );
    expect(screen.getByLabelText(/یادداشت/)).toHaveValue("یادداشت پیش‌نویس");
  });

  it("switching patients never carries another patient's lines or draft across", async () => {
    mockHooks({ connections: { data: [...ACTIVE_CONNECTIONS, SECOND_CONNECTION] } });
    renderPage();

    await selectConnectedPatient("abcd1234");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- copy action
    await act(async () => {
      userEvent.click(
        within(screen.getByTestId("template-source-t-1")).getByRole("button", {
          name: "استفاده",
        }),
      );
    });
    expect(screen.getByTestId("item-row-1")).toBeInTheDocument();

    await selectConnectedPatient("wxyz9876");

    // The second patient starts from a clean single row.
    expect(screen.getByTestId("item-row-0")).toBeInTheDocument();
    expect(screen.queryByTestId("item-row-1")).not.toBeInTheDocument();
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("");
    expect(screen.queryByTestId("draft-restored-notice")).not.toBeInTheDocument();
  });

  it("a successful submit clears the local draft (a draft is not a prescription)", async () => {
    mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem();

    const key = draftKey(USER_ID, "p-1");
    await waitFor(() => expect(window.localStorage.getItem(key)).toBeTruthy(), {
      timeout: 3000,
    });

    await reviewAndSubmit();

    await waitFor(() => expect(window.localStorage.getItem(key)).toBeNull());
  });

  it("the review step shows exactly what will be submitted and «ویرایش» returns with state intact", async () => {
    const { mutateAsync } = mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- step change
    await act(async () => {
      userEvent.click(screen.getByTestId("go-to-review"));
    });

    const review = await screen.findByTestId("prescription-review");
    expect(review).toHaveTextContent("abcd1234");
    expect(review).toHaveTextContent("متفورمین ۵۰۰");
    expect(review).toHaveTextContent("1 tab");
    expect(mutateAsync).not.toHaveBeenCalled();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- back to edit
    await act(async () => {
      userEvent.click(screen.getByTestId("review-edit"));
    });

    expect(screen.queryByTestId("prescription-review")).not.toBeInTheDocument();
    expect(within(screen.getByTestId("item-row-0")).getByLabelText(/دوز/)).toHaveValue("1 tab");
  });

  it("save-as-template stores the lines with NO patient identity", async () => {
    const { createTemplate } = mockHooks();
    renderPage();
    await selectConnectedPatient();
    await fillValidItem();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- opens the dialog
    await act(async () => {
      userEvent.click(screen.getByTestId("open-save-template"));
    });

    // eslint-disable-next-line testing-library/no-unnecessary-act -- controlled input
    await act(async () => {
      userEvent.type(screen.getByLabelText("نام قالب"), "قالب تست");
    });
    // eslint-disable-next-line testing-library/no-unnecessary-act -- submits the mutation
    await act(async () => {
      userEvent.click(screen.getByTestId("save-template-submit"));
    });

    await waitFor(() => expect(createTemplate).toHaveBeenCalledTimes(1));
    const payload = createTemplate.mock.calls[0][0];
    expect(payload.name).toBe("قالب تست");
    expect(payload.items[0]).toEqual(
      expect.objectContaining({ medication_id: "m1", dosage: "1 tab", quantity: 30 }),
    );
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("p-1");
    expect(serialized).not.toContain("abcd1234");
    expect(serialized).not.toContain("patient_id");
  });

  it("changing the source after a failed submit issues a NEW idempotency key (never replays another row)", async () => {
    const { mutateAsync } = mockHooks();
    mutateAsync
      .mockRejectedValueOnce({ status: 400, message: "duplicate medication" })
      .mockResolvedValueOnce({ data: { prescription_id: "rx-2" } });
    renderPage();

    await selectConnectedPatient();
    await fillValidItem();
    await reviewAndSubmit();
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    const firstKey = mutateAsync.mock.calls[0][0].idempotency_key;

    // Back to edit after the failure, then copy a template (new payload identity).
    // eslint-disable-next-line testing-library/no-unnecessary-act -- copy action
    await act(async () => {
      userEvent.click(
        within(screen.getByTestId("template-source-t-1")).getByRole("button", {
          name: "استفاده",
        }),
      );
    });
    await reviewAndSubmit();

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(2));
    const secondKey = mutateAsync.mock.calls[1][0].idempotency_key;
    expect(secondKey).not.toBe(firstKey);
  });

  it("the page copy stays productivity-only: no clinical advice vocabulary anywhere", async () => {
    mockHooks();
    renderPage();
    await selectConnectedPatient();

    const text = document.body.textContent ?? "";
    [
      "recommend",
      "suggest",
      "بهترین دارو",
      "توصیه می‌شود",
      "پیشنهاد بالینی",
      "درمان مناسب",
      "هوش مصنوعی",
    ].forEach((term) => {
      expect(text.toLowerCase()).not.toContain(term.toLowerCase());
    });
  });
});
