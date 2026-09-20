import { normalizeApiError } from "../api/client";

/**
 * Central error mapping for the patient↔pharmacy connection flows
 * (Pharmacy Phase-1) — the same architecture as utils/authErrors:
 * API error → stable code/status → honest Persian message. Raw backend
 * strings are never rendered.
 *
 * Backend contract (shared with the Patient App — one system, no parallel
 * logic):
 *   GET  /connection-requests/lookup   404 invalid code · 410 expired/consumed
 *                                      403 self-lookup · 429 rate-limited (5/min)
 *   POST /connection-requests/{id}/accept
 *                                      403 CONNECTION_PHARMACY_ROLE_REQUIRED /
 *                                          no active membership / duplicate active
 *                                          connection · 404 unknown request ·
 *                                      410 not pending / expired
 *   POST /connection-requests/{id}/reject   404 · 410
 *   GET  /pharmacy/connections         403 no active membership (fail closed)
 */

export const CONNECTION_MESSAGES = {
  invalidCode:
    "کد واردشده معتبر نیست؛ هیچ درخواست اتصالی با این کد پیدا نشد.",
  expiredOrUsed:
    "این کد منقضی یا قبلاً مصرف شده است؛ از بیمار بخواهید کد تازه‌ای در اپ یارا بسازد.",
  rateLimited:
    "تلاش‌های بیش از حد در زمان کوتاه؛ لطفاً یک دقیقه صبر کنید و دوباره تلاش کنید.",
  forbidden: "دسترسی شما به این درخواست مجاز نیست.",
  membershipRequired:
    "فقط داروساز دارای عضویت فعال در داروخانه می‌تواند اتصال را مدیریت کند.",
  duplicateConnection:
    "پذیرش اتصال ممکن نشد؛ ممکن است اتصال فعالی با این بیمار وجود داشته باشد.",
  networkError:
    "ارتباط با سرور قطع شد؛ اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.",
  serverError:
    "سرور در پردازش این درخواست دچار مشکل شد؛ لطفاً دوباره تلاش کنید.",
  actionFailed: "انجام عملیات ناموفق بود؛ لطفاً دوباره تلاش کنید.",
  listFailed:
    "دریافت فهرست اتصال‌ها با مشکل مواجه شد؛ لطفاً دوباره تلاش کنید.",
};

/** Persian labels for the server-enforced pharmacy permission vocabulary. */
export const PHARMACY_PERMISSION_LABELS = {
  view_prescriptions: "مشاهدهٔ نسخه‌ها",
  manage_refills: "مدیریت درخواست‌های تمدید",
};

/**
 * @param {unknown} error  raw axios/api error or an already-normalized envelope
 * @param {"lookup"|"accept"|"reject"|"list"} context
 * @returns {{ message: string, correlationId: string|null }}
 */
export function describeConnectionError(error, context = "lookup") {
  const normalized = error?.raw !== undefined ? error : normalizeApiError(error);
  const { code, status, correlation_id: correlationId } = normalized;
  const reply = (message) => ({ message, correlationId });

  if (status == null) return reply(CONNECTION_MESSAGES.networkError);
  if (status === 429) return reply(CONNECTION_MESSAGES.rateLimited);
  if (status >= 500) return reply(CONNECTION_MESSAGES.serverError);

  if (code === "CONNECTION_PHARMACY_ROLE_REQUIRED") {
    return reply(CONNECTION_MESSAGES.membershipRequired);
  }

  if (status === 404) return reply(CONNECTION_MESSAGES.invalidCode);
  if (status === 410) return reply(CONNECTION_MESSAGES.expiredOrUsed);

  if (status === 403) {
    // accept: 403 without our stable role code is either the membership gate
    // (fail closed) or the duplicate-active-connection refusal.
    if (context === "accept") return reply(CONNECTION_MESSAGES.duplicateConnection);
    // lookup/reject: self-connection or non-requester refusals.
    if (context === "lookup" || context === "reject") {
      return reply(CONNECTION_MESSAGES.forbidden);
    }
    // list: the membership gate failed closed.
    return reply(CONNECTION_MESSAGES.membershipRequired);
  }

  return reply(
    context === "list"
      ? CONNECTION_MESSAGES.listFailed
      : CONNECTION_MESSAGES.actionFailed,
  );
}
