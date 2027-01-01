/**
 * Centralized authentication error mapping (Login/Register).
 *
 * Architecture (task §28):  API error → stable code → domain error → Persian
 * user-facing message. Components never parse backend strings themselves and
 * never render a raw server message unchecked (§29): they hand the error to
 * `describeAuthError`, which switches on the envelope's `code`/`status`.
 *
 * Envelope contract (backend AllExceptionsFilter):
 *   { code, message, status, correlation_id, path, details? }
 * Login/register domain codes (auth.service.ts):
 *   AUTH.INVALID_CREDENTIALS  — unknown account OR wrong password (deliberately
 *                               indistinguishable: no account-existence oracle)
 *   AUTH.ACCOUNT_SUSPENDED    — correct password, account not active (OPS-010:
 *                               only the credential holder learns this)
 *   AUTH.DUPLICATE_ACCOUNT    — email OR phone already in use (deliberately
 *                               indistinguishable)
 * DTO validation codes arrive in details.validation_errors (AUTH.PASSWORD_*,
 * AUTH.PHONE_REQUIRED, ...) per OPS-101.
 */
import { normalizeApiError } from "../api/client";

export const AUTH_MESSAGES = {
  invalidCredentials: "ایمیل یا رمز عبور صحیح نیست.",
  accountSuspended:
    "حساب کاربری شما غیرفعال شده است. برای بازیابی دسترسی با پشتیبانی تماس بگیرید.",
  duplicateAccount: "این ایمیل یا شمارهٔ موبایل قبلاً ثبت شده است.",
  rateLimited: "درخواست‌های زیادی ارسال شده است. لطفاً کمی بعد دوباره تلاش کنید.",
  serverError: "مشکلی در سرور رخ داده است. لطفاً دوباره تلاش کنید.",
  networkError:
    "ارتباط با سرور برقرار نشد. اتصال اینترنت یا وضعیت سرور را بررسی کنید.",
  forbidden: "شما اجازهٔ انجام این عمل را ندارید.",
  panelRoleNotAllowed:
    "این حساب برای ورود به پنل عملیات مجاز نیست. فقط حساب‌های کارکنان با فضای کاری معتبر می‌توانند وارد شوند.",
  invalidInput: "اطلاعات واردشده معتبر نیست. لطفاً ورودی‌ها را بررسی کنید.",
  registerFailed: "ثبت‌نام در حال حاضر با مشکل مواجه شده است. لطفاً دوباره تلاش کنید.",
};

/** DTO validation codes → field-level Persian messages (mirrors RegisterDto/LoginDto). */
const VALIDATION_CODE_MESSAGES = {
  "AUTH.PASSWORD_REQUIRED": { field: "password", message: "رمز عبور را وارد کنید." },
  "AUTH.PASSWORD_MIN_LENGTH": {
    field: "password",
    message: "رمز عبور باید حداقل ۸ کاراکتر باشد.",
  },
  "AUTH.PASSWORD_UPPERCASE_REQUIRED": {
    field: "password",
    message: "رمز عبور باید حداقل یک حرف بزرگ انگلیسی داشته باشد.",
  },
  "AUTH.PASSWORD_LOWERCASE_REQUIRED": {
    field: "password",
    message: "رمز عبور باید حداقل یک حرف کوچک انگلیسی داشته باشد.",
  },
  "AUTH.PASSWORD_DIGIT_REQUIRED": {
    field: "password",
    message: "رمز عبور باید حداقل یک عدد داشته باشد.",
  },
  "AUTH.PASSWORD_SPECIAL_REQUIRED": {
    field: "password",
    message: "رمز عبور باید حداقل یک کاراکتر ویژه داشته باشد.",
  },
  "AUTH.PHONE_REQUIRED": {
    field: "phone_number",
    message: "شمارهٔ موبایل را وارد کنید.",
  },
  "AUTH.ROLE_NOT_ALLOWED": { field: null, message: AUTH_MESSAGES.forbidden },
};

function mapValidationErrors(details) {
  const items = details?.validation_errors;
  if (!Array.isArray(items) || items.length === 0) return null;

  for (const item of items) {
    const known = VALIDATION_CODE_MESSAGES[item];
    if (known) return known;
  }
  // class-validator's default @IsEmail() message carries no stable code.
  if (items.some((item) => /email/i.test(String(item)))) {
    return { field: "email", message: "فرمت ایمیل صحیح نیست." };
  }
  return null;
}

/**
 * Map ANY login/register failure to one user-facing Persian message.
 *
 * @param {unknown} error    axios error or already-normalized envelope
 * @param {"login"|"register"} context
 * @returns {{ field: string|null, message: string, correlationId: string|null }}
 *   `field` is set when the error belongs next to a specific input.
 */
export function describeAuthError(error, context = "login") {
  const normalized = normalizeApiError(error);
  const { code, status, details, correlation_id: correlationId } = normalized;
  const reply = (field, message) => ({ field, message, correlationId });

  // No HTTP response at all → network failure / timeout. Never claim a
  // credential problem we did not observe.
  if (status == null) return reply(null, AUTH_MESSAGES.networkError);

  if (status === 429) return reply(null, AUTH_MESSAGES.rateLimited);
  if (status >= 500) return reply(null, AUTH_MESSAGES.serverError);
  if (code === "AUTH.PANEL_ROLE_NOT_ALLOWED" || code === "PANEL_ROLE_NOT_ALLOWED") {
    return reply(null, AUTH_MESSAGES.panelRoleNotAllowed);
  }
  if (status === 403) return reply(null, AUTH_MESSAGES.forbidden);

  if (status === 400) {
    const mapped = mapValidationErrors(details);
    if (mapped) return reply(mapped.field, mapped.message);
    return reply(null, AUTH_MESSAGES.invalidInput);
  }

  if (status === 401) {
    if (code === "AUTH.ACCOUNT_SUSPENDED") {
      return reply(null, AUTH_MESSAGES.accountSuspended);
    }
    if (code === "AUTH.DUPLICATE_ACCOUNT") {
      return reply(null, AUTH_MESSAGES.duplicateAccount);
    }
    if (context === "register") {
      // A 401 on registration that is neither duplicate nor validation:
      // honest generic failure, never a fabricated reason.
      return reply(null, AUTH_MESSAGES.registerFailed);
    }
    // AUTH.INVALID_CREDENTIALS, generic UNAUTHORIZED, anything else on login:
    // ONE secure message — never reveal whether the email exists.
    return reply(null, AUTH_MESSAGES.invalidCredentials);
  }

  // Validation codes can surface on other statuses too (defensive).
  const mapped = mapValidationErrors(details);
  if (mapped) return reply(mapped.field, mapped.message);

  return reply(
    null,
    context === "register"
      ? AUTH_MESSAGES.registerFailed
      : AUTH_MESSAGES.invalidCredentials,
  );
}
