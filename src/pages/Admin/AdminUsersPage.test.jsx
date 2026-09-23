import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminUsersPage from "./AdminUsersPage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");
jest.setTimeout(15000);

const anAdmin = () => aPharmacistUser({ role: "admin" });

const PAGE = {
  total: 42,
  page: 1,
  limit: 10,
  users: [
    {
      user_id: "u-1",
      email: "a***@e***", // masked by the SERVER
      phone_number: "+989***01",
      role: "patient",
      status: "active",
      created_at: "2026-03-01T10:00:00Z",
    },
    {
      user_id: "u-2",
      email: "staff@yara.health", // unmasked for pii.read holders
      phone_number: "+989140000405",
      role: "doctor",
      status: "suspended",
      created_at: "2026-03-02T10:00:00Z",
    },
  ],
};

describe("AdminUsersPage (OPS-031 — server-driven PII masking)", () => {
  it("renders the server rows verbatim — masked values stay masked, unmasked stay unmasked", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(await screen.findByText("a***@e***")).toBeInTheDocument();
    expect(screen.getByText("staff@yara.health")).toBeInTheDocument();
    // The real total drives the pagination caption (MUI composes its own text).
    const paginationText = document.body.textContent ?? "";
    expect(paginationText).toContain("42");
  });

  it("shows the truthful empty state when no row matches", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: { total: 0, page: 1, limit: 10, users: [] } });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(await screen.findByText("کاربری با این معیارها در سرور یافت نشد.")).toBeInTheDocument();
  });

  it("shows a truthful error with retry — never fake rows", async () => {
    adminApi.listAdminUsers.mockRejectedValue(new Error("boom"));

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دریافت فهرست کاربران از سرور ناموفق بود. ردیف ساختگی نشان داده نمی‌شود."),
    ).toBeInTheDocument();

    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });
    await userEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    expect(await screen.findByText("a***@e***")).toBeInTheDocument();
  });

  it("sends 1-based pagination and filter params to the real endpoint", async () => {
    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });

    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await userEvent.type(screen.getByLabelText("جست‌وجو (نام، ایمیل یا شماره)"), "ops031");
    await userEvent.click(screen.getByRole("button", { name: "جست‌وجو" }));

    expect(adminApi.listAdminUsers).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, limit: 10, q: "ops031" }),
    );
  });
});

/**
 * SUPER-ADMIN FOUNDATION §9-§11 — User & Access Management UI.
 *
 * Everything here rides the REAL OPS-010 backend surface (mocked at the API
 * boundary only): create-with-invite, role change and suspend/activate, with
 * the server's lockout rules explained honestly in the UI. No fake success —
 * every refusal maps to a truthful Persian message.
 */
const SUPER = () => aPharmacistUser({ role: "super_admin", user_id: "super-me" });

const SUPER_ROW = {
  user_id: "u-9",
  email: "owner@yara.health",
  phone_number: "+9990000000009",
  role: "super_admin",
  status: "active",
  created_at: "2026-03-03T10:00:00Z",
};

async function clickButton(name, scope = screen) {
  // eslint-disable-next-line testing-library/no-unnecessary-act -- draining the handler's promise chain, not wrapping assertions
  await act(async () => {
    // Scoped row queries are intentional; this is not a render-result query.
    // eslint-disable-next-line testing-library/prefer-screen-queries
    await userEvent.click(scope.getByRole("button", { name }));
  });
}

function rowOf(emailText) {
  return screen.getByText(emailText).closest("tr");
}

async function fillCreateForm({
  email = "new.staff@yara.example",
  phone = "+989123456789",
  password = "Sup3r-Secret!",
} = {}) {
  await clickButton("ایجاد کاربر");
  await screen.findByText("ایجاد حساب کارکنان");
  await userEvent.type(screen.getByLabelText("نام کاربر جدید"), "نووا");
  await userEvent.type(screen.getByLabelText("نام خانوادگی کاربر جدید"), "کریمی");
  await userEvent.type(screen.getByLabelText("ایمیل کاربر جدید"), email);
  await userEvent.type(screen.getByLabelText("شماره تماس کاربر جدید"), phone);
  await userEvent.type(screen.getByLabelText("رمز عبور کاربر جدید"), password);
  await userEvent.type(screen.getByLabelText("تکرار رمز عبور کاربر جدید"), password);
}

describe("AdminUsersPage — User & Access Management (SUPER-ADMIN FOUNDATION)", () => {
  beforeEach(() => {
    adminApi.listAdminUsers.mockResolvedValue({ data: PAGE });
    adminApi.createStaffUser.mockResolvedValue({ data: { user_id: "u-new" } });
    adminApi.updateUserRole.mockResolvedValue({ data: {} });
    adminApi.setUserStatus.mockResolvedValue({ data: {} });
  });

  it("the create dialog submits ONLY backend-supported fields and reports the truthful outcome", async () => {
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await fillCreateForm();
    await clickButton("ساخت حساب");

    expect(adminApi.createStaffUser).toHaveBeenCalledWith({
      first_name: "نووا",
      last_name: "کریمی",
      email: "new.staff@yara.example",
      phone_number: "+989123456789",
      password: "Sup3r-Secret!",
      password_confirmation: "Sup3r-Secret!",
      role: "support",
    });
    expect(await screen.findByText(/ایمیل دعوت تحویل داده نشد/)).toBeInTheDocument();
    expect(screen.queryByText(/ارسال شد/)).toBeNull();
  });

  it("the submit button stays disabled until every backend rule is satisfiable (no doomed requests)", async () => {
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await clickButton("ایجاد کاربر");
    const submit = screen.getByRole("button", { name: "ساخت حساب" });
    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByLabelText("ایمیل کاربر جدید"), "not-an-email");
    expect(submit).toBeDisabled();

    // complete every OTHER field validly; the invalid email alone must keep
    // the submit disabled (no doomed request)
    await userEvent.type(screen.getByLabelText("نام کاربر جدید"), "نووا");
    await userEvent.type(screen.getByLabelText("نام خانوادگی کاربر جدید"), "کریمی");
    await userEvent.type(screen.getByLabelText("شماره تماس کاربر جدید"), "+989123456789");
    await userEvent.type(screen.getByLabelText("رمز عبور کاربر جدید"), "Sup3r-Secret!");
    await userEvent.type(screen.getByLabelText("تکرار رمز عبور کاربر جدید"), "Sup3r-Secret!");
    expect(submit).toBeDisabled();

    // a weak password also keeps it disabled even when everything else is valid
    await userEvent.clear(screen.getByLabelText("ایمیل کاربر جدید"));
    await userEvent.type(screen.getByLabelText("ایمیل کاربر جدید"), "new.staff@yara.example");
    await userEvent.clear(screen.getByLabelText("رمز عبور کاربر جدید"));
    await userEvent.type(screen.getByLabelText("رمز عبور کاربر جدید"), "weak");
    expect(submit).toBeDisabled(); // fails length/case/digit/special rules
    expect(adminApi.createStaffUser).not.toHaveBeenCalled();
  });

  it("a duplicate email/phone (409) shows the honest conflict — never a fake success", async () => {
    adminApi.createStaffUser.mockRejectedValue({
      response: { status: 409, data: { message: "Email or phone number already in use" } },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await fillCreateForm();
    await clickButton("ساخت حساب");

    expect(
      await screen.findByText("این ایمیل یا شمارهٔ تماس قبلاً ثبت شده است."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/حساب ساخته شد/)).toBeNull();
  });

  it("backend validation codes (400 AUTH.*) map to Persian guidance — the raw code never renders", async () => {
    adminApi.createStaffUser.mockRejectedValue({
      response: { status: 400, data: { message: ["AUTH.PHONE_E164_FORMAT"] } },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await fillCreateForm();
    await clickButton("ساخت حساب");

    expect(
      await screen.findByText(/شمارهٔ تماس باید با \+ و در قالب E\.164 باشد/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/AUTH\.PHONE_E164_FORMAT/)).toBeNull();
  });

  it("suspend/activate hit the real status endpoint per row state", async () => {
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await clickButton("تعلیق", within(rowOf("a***@e***")));
    expect(adminApi.setUserStatus).not.toHaveBeenCalled();
    const reason = screen.getByLabelText("دلیل تعلیق");
    await userEvent.type(reason, "نقض سیاست دسترسی");
    await clickButton("تأیید تعلیق");
    await waitFor(() => {
      expect(adminApi.setUserStatus).toHaveBeenCalledWith(
        "u-1",
        "suspended",
        "نقض سیاست دسترسی",
      );
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await clickButton("فعال‌سازی", within(rowOf("staff@yara.health")));
    await screen.findByRole("heading", { name: "فعال‌سازی حساب" });
    await clickButton("تأیید فعال‌سازی");
    await waitFor(() => {
      expect(adminApi.setUserStatus).toHaveBeenCalledWith("u-2", "active", undefined);
    });
  });

  it("role change goes through the dialog and the real role endpoint", async () => {
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await clickButton("تغییر نقش", within(rowOf("staff@yara.health")));
    await screen.findByText(/تغییر نقش staff@yara\.health/);

    await userEvent.click(screen.getByLabelText("نقش جدید"));
    await userEvent.click(await screen.findByRole("option", { name: "مدیر" }));
    await clickButton("ثبت تغییر نقش");

    expect(adminApi.updateUserRole).toHaveBeenCalledWith("u-2", "admin");
  });

  it("a last-active-admin refusal (409) surfaces honestly on the role dialog", async () => {
    adminApi.updateUserRole.mockRejectedValue({
      response: { status: 409, data: { message: "Cannot remove the last active admin" } },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await clickButton("تغییر نقش", within(rowOf("staff@yara.health")));
    await userEvent.click(screen.getByLabelText("نقش جدید"));
    await userEvent.click(await screen.findByRole("option", { name: "مدیر" }));
    await clickButton("ثبت تغییر نقش");

    expect(
      await screen.findByText("نمی‌توان آخرین مدیر فعال را تنزل داد یا معلق کرد."),
    ).toBeInTheDocument();
  });

  it("a super_admin row is locked for a plain admin (server rule explained, buttons disabled)", async () => {
    adminApi.listAdminUsers.mockResolvedValue({
      data: { total: 1, page: 1, limit: 10, users: [SUPER_ROW] },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("owner@yara.health");
    const row = rowOf("owner@yara.health");

    const roleBtn = within(row).getByRole("button", { name: "تغییر نقش" });
    const suspendBtn = within(row).getByRole("button", { name: "تعلیق" });
    expect(roleBtn).toBeDisabled();
    expect(suspendBtn).toBeDisabled();
    expect(roleBtn).toHaveAttribute(
      "title",
      "فقط یک مدیر ارشد می‌تواند حساب مدیر ارشد را تغییر دهد.",
    );
  });

  it("a super_admin actor MAY act on a super_admin row (and sees the explicit-policy warning in the dialog)", async () => {
    adminApi.listAdminUsers.mockResolvedValue({
      data: { total: 1, page: 1, limit: 10, users: [SUPER_ROW] },
    });
    renderWithAuth(<AdminUsersPage />, { user: SUPER() });
    await screen.findByText("owner@yara.health");
    const row = rowOf("owner@yara.health");

    const roleBtn = within(row).getByRole("button", { name: "تغییر نقش" });
    expect(roleBtn).toBeEnabled();
    await userEvent.click(roleBtn);
    expect(
      await screen.findByText(/تنزل آن فقط با سیاست صریح سرور انجام می‌شود/),
    ).toBeInTheDocument();
  });

  it("nobody acts on their OWN row (self-lockout explained before the doomed click)", async () => {
    adminApi.listAdminUsers.mockResolvedValue({
      data: {
        total: 1,
        page: 1,
        limit: 10,
        users: [{ ...SUPER_ROW, user_id: "11111111-1111-1111-1111-111111111111", role: "admin" }],
      },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("owner@yara.health");
    const row = rowOf("owner@yara.health");

    expect(within(row).getByRole("button", { name: "تغییر نقش" })).toBeDisabled();
    expect(within(row).getByRole("button", { name: "تعلیق" })).toHaveAttribute(
      "title",
      "تغییر نقش یا وضعیت حساب خودتان مجاز نیست.",
    );
  });

  it("the role filter and rows speak the super_admin role truthfully (مدیر ارشد)", async () => {
    adminApi.listAdminUsers.mockResolvedValue({
      data: { total: 1, page: 1, limit: 10, users: [SUPER_ROW] },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });

    expect(await screen.findByText("مدیر ارشد")).toBeInTheDocument(); // the row's role cell
    await userEvent.click(screen.getByLabelText("نقش"));
    expect(await screen.findByRole("option", { name: "مدیر ارشد" })).toBeInTheDocument();
  });

  it("a create failure for a session problem (401) tells the truth about the session", async () => {
    adminApi.createStaffUser.mockRejectedValue({
      response: { status: 401, data: { message: "Unauthorized" } },
    });
    renderWithAuth(<AdminUsersPage />, { user: anAdmin() });
    await screen.findByText("a***@e***");

    await fillCreateForm();
    await clickButton("ساخت حساب");

    expect(
      await screen.findByText("نشست شما معتبر نیست؛ لطفاً دوباره وارد شوید."),
    ).toBeInTheDocument();
  });
});
