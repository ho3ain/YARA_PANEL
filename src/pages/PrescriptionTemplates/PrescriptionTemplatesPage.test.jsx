import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PrescriptionTemplatesPage from "./PrescriptionTemplatesPage";
import * as hooks from "../../api/hooks";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";

/**
 * مدیریت قالب‌ها — §25، §27.
 *
 * پین‌ها: فهرست واقعی از سرور (بدون دادهٔ جعلی)، آرشیو به‌جای حذف، تکثیر =
 * ساخت قالب جدید (منبع دست‌نخورده)، تغییر نام با خطای صادقانهٔ «نام تکراری»،
 * و پین/برداشتن پین. هیچ عملیاتی در این صفحه نسخهٔ ثبت‌شده را تغییر نمی‌دهد.
 */
jest.mock("../../api/hooks");

const TEMPLATES = [
  {
    template_id: "t-1",
    name: "قالب روتین قند",
    is_favorite: true,
    use_count: 4,
    last_used_at: "2026-09-20T08:00:00.000Z",
    created_at: "2026-08-01T08:00:00.000Z",
    archived_at: null,
    items: [
      {
        medication_id: "m1",
        medication_name: "متفورمین ۵۰۰",
        dosage: "1 tab",
        quantity: 30,
        duration: "۳۰ روز",
        instructions: "بعد از غذا",
      },
      { medication_id: "m2", medication_name: "آملودیپین ۵", dosage: "1 tab", quantity: 30 },
    ],
  },
  {
    template_id: "t-2",
    name: "قالب آرشیو‌شده",
    is_favorite: false,
    use_count: 0,
    archived_at: "2026-09-01T08:00:00.000Z",
    items: [],
  },
];

function mockHooks(overrides = {}) {
  const refetch = jest.fn();
  jest.spyOn(hooks, "usePrescriptionTemplates").mockReturnValue({
    data: TEMPLATES,
    isPending: false,
    isError: false,
    refetch,
    ...overrides.templates,
  });

  const update = jest.fn().mockResolvedValue({ data: {} });
  jest.spyOn(hooks, "useUpdatePrescriptionTemplate").mockReturnValue({
    mutateAsync: update,
    isPending: false,
    ...overrides.update,
  });

  const duplicate = jest.fn().mockResolvedValue({ data: { template_id: "t-3", name: "کپی قالب" } });
  jest.spyOn(hooks, "useDuplicatePrescriptionTemplate").mockReturnValue({
    mutateAsync: duplicate,
    isPending: false,
    ...overrides.duplicate,
  });

  const archive = jest.fn().mockResolvedValue({ data: {} });
  jest.spyOn(hooks, "useArchivePrescriptionTemplate").mockReturnValue({
    mutateAsync: archive,
    isPending: false,
    ...overrides.archive,
  });

  const favorite = jest.fn().mockResolvedValue({ data: {} });
  jest.spyOn(hooks, "useSetPrescriptionTemplateFavorite").mockReturnValue({
    mutateAsync: favorite,
    isPending: false,
    ...overrides.favorite,
  });

  return { refetch, update, duplicate, archive, favorite };
}

function renderPage() {
  return renderWithAuth(<PrescriptionTemplatesPage />, {
    user: aPharmacistUser(),
    route: "/pharmacy/prescription-templates",
  });
}

describe("PrescriptionTemplatesPage", () => {
  beforeEach(() => jest.resetAllMocks());

  it("renders the real template list with its line counts and usage metadata", () => {
    mockHooks();
    renderPage();

    expect(screen.getByTestId("template-card-t-1")).toHaveTextContent("قالب روتین قند");
    expect(screen.getByTestId("template-card-t-1")).toHaveTextContent(/۲ دارو/);
    expect(screen.getByTestId("template-card-t-1")).toHaveTextContent(/۴ بار استفاده/);
    expect(screen.getByTestId("template-card-t-2")).toHaveTextContent("قالب آرشیو‌شده");
  });

  it("shows an honest empty state (no invented rows)", () => {
    mockHooks({ templates: { data: [] } });
    renderPage();

    expect(screen.getByTestId("templates-empty")).toHaveTextContent(/هنوز قالبی ندارید/);
    expect(screen.queryByTestId("template-card-t-1")).not.toBeInTheDocument();
  });

  it("shows a loading state and a retryable error state", async () => {
    const { refetch } = mockHooks({ templates: { data: undefined, isPending: true } });
    const { rerender } = renderPage();
    expect(screen.getByText(/در حال دریافت قالب‌ها…/)).toBeInTheDocument();

    jest.spyOn(hooks, "usePrescriptionTemplates").mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    });
    rerender(
      // Same tree; the hook mock now reports the failure.
      <PrescriptionTemplatesPage />,
    );

    expect(await screen.findByText(/دریافت قالب‌ها ناموفق بود/)).toBeInTheDocument();
    // eslint-disable-next-line testing-library/no-unnecessary-act -- retry triggers a refetch
    await act(async () => {
      userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    });
    expect(refetch).toHaveBeenCalled();
  });

  it("previews the stored lines without leaving the list", async () => {
    mockHooks();
    renderPage();

    const card = screen.getByTestId("template-card-t-1");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- toggles a collapse
    await act(async () => {
      userEvent.click(screen.getByTestId("preview-t-1"));
    });

    const lines = await within(card).findByTestId("template-lines-t-1");
    expect(lines).toHaveTextContent(/متفورمین ۵۰۰/);
    expect(lines).toHaveTextContent(/دوز: 1 tab/);
  });

  it("renames through the real endpoint and maps NAME_TAKEN to Persian", async () => {
    const { update } = mockHooks();
    update.mockRejectedValueOnce({ code: "PRESCRIPTION_TEMPLATE_NAME_TAKEN", status: 409 });
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- opens the inline editor
    await act(async () => {
      userEvent.click(screen.getByTestId("rename-t-1"));
    });

    const input = screen.getByLabelText("نام جدید قالب");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- controlled input + submit
    await act(async () => {
      userEvent.clear(input);
      userEvent.type(input, "نام تکراری");
      userEvent.click(screen.getByTestId("rename-save-t-1"));
    });

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0]).toEqual({
      templateId: "t-1",
      data: { name: "نام تکراری" },
    });
    expect(
      await screen.findByText(/قالبی با این نام دارید؛ نام دیگری انتخاب کنید/),
    ).toBeInTheDocument();
  });

  it("rejects a blank rename locally (never sends an empty name)", async () => {
    const { update } = mockHooks();
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- opens the inline editor
    await act(async () => {
      userEvent.click(screen.getByTestId("rename-t-1"));
    });

    const input = await screen.findByLabelText("نام جدید قالب");
    // eslint-disable-next-line testing-library/no-unnecessary-act -- controlled input + submit
    await act(async () => {
      userEvent.clear(input);
      userEvent.click(screen.getByTestId("rename-save-t-1"));
    });

    expect(update).not.toHaveBeenCalled();
    expect(screen.getByText("نام قالب نمی‌تواند خالی باشد.")).toBeInTheDocument();
  });

  it("duplicates by creating a NEW template (the source is untouched)", async () => {
    const { duplicate } = mockHooks();
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- dispatches the mutation
    await act(async () => {
      userEvent.click(screen.getByTestId("duplicate-t-1"));
    });

    await waitFor(() => expect(duplicate).toHaveBeenCalledTimes(1));
    expect(duplicate.mock.calls[0][0]).toEqual({ templateId: "t-1", data: {} });
    expect(await screen.findByTestId("templates-status")).toHaveTextContent(
      /کپی «کپی قالب» ساخته شد/,
    );
  });

  it("archives instead of deleting, and archived cards lose their mutating actions", async () => {
    const { archive } = mockHooks();
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- dispatches the mutation
    await act(async () => {
      userEvent.click(screen.getByTestId("archive-t-1"));
    });

    await waitFor(() => expect(archive).toHaveBeenCalledTimes(1));
    expect(archive.mock.calls[0][0]).toBe("t-1");
    expect(await screen.findByTestId("templates-status")).toHaveTextContent(
      /آرشیو شد و از فهرست «شروع با» خارج شد/,
    );

    // The already-archived card cannot be renamed/duplicated/archived again.
    expect(screen.getByTestId("rename-t-2")).toBeDisabled();
    expect(screen.getByTestId("duplicate-t-2")).toBeDisabled();
    expect(screen.getByTestId("archive-t-2")).toBeDisabled();
  });

  it("toggles the pin with the real flag value", async () => {
    const { favorite } = mockHooks();
    renderPage();

    const pin = screen.getByTestId("favorite-t-1");
    expect(pin).toHaveAttribute("aria-pressed", "true");

    // eslint-disable-next-line testing-library/no-unnecessary-act -- dispatches the mutation
    await act(async () => {
      userEvent.click(pin);
    });

    await waitFor(() => expect(favorite).toHaveBeenCalledTimes(1));
    expect(favorite.mock.calls[0][0]).toEqual({ templateId: "t-1", isFavorite: false });
  });

  it("searches through the documented query parameter", async () => {
    mockHooks();
    const useTemplates = jest.spyOn(hooks, "usePrescriptionTemplates");
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- controlled input (debounced search)
    await act(async () => {
      userEvent.type(screen.getByLabelText("جست‌وجوی قالب"), "قند");
    });

    await waitFor(
      () => {
        const lastCall = useTemplates.mock.calls[useTemplates.mock.calls.length - 1][0];
        expect(lastCall).toEqual(expect.objectContaining({ search: "قند" }));
      },
      { timeout: 2000 },
    );
  });

  it("asks for archived rows through the documented flag", async () => {
    mockHooks();
    const useTemplates = jest.spyOn(hooks, "usePrescriptionTemplates");
    renderPage();

    // eslint-disable-next-line testing-library/no-unnecessary-act -- toggles the switch
    await act(async () => {
      userEvent.click(screen.getByRole("checkbox", { name: /نمایش قالب‌های آرشیو‌شده/ }));
    });

    await waitFor(() => {
      const lastCall = useTemplates.mock.calls[useTemplates.mock.calls.length - 1][0];
      expect(lastCall).toEqual(expect.objectContaining({ includeArchived: true }));
    });
  });

  it("never shows patient identity or clinical wording on the management page", () => {
    mockHooks();
    renderPage();

    const text = document.body.textContent ?? "";
    expect(text).not.toContain("p-1");
    expect(text.toLowerCase()).not.toContain("recommend");
    expect(text.toLowerCase()).not.toContain("suggest");
    expect(text).not.toContain("توصیه");
    expect(text).not.toContain("پیشنهاد بالینی");
  });

  it("links back to the create page (the only place a template is used)", () => {
    mockHooks();
    renderPage();

    const link = screen.getByRole("link", { name: "ثبت نسخه" });
    expect(link).toHaveAttribute("href", "/pharmacy/prescriptions/create");
  });
});
