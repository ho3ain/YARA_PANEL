import { normalizeApiError } from "../api/client";

/**
 * PHR Phase-3 — central error mapping for the staff + pharmacy-profile +
 * user-profile flows. Same architecture as utils/connectionErrors and
 * utils/authErrors: API error (normalized OR raw axios) → stable backend
 * code/status → honest Persian message. Raw backend strings are NEVER
 * rendered; nothing is invented on success paths.
 *
 * Backend contract (all server-derived scope, no client org/pharmacy id):
 *   GET    /pharmacy/staff                     403 no active membership
 *   POST   /pharmacy/staff/invite              400 STAFF_INVITE_EMAIL_INVALID /
 *                                                STAFF_INVITE_ROLE_INVALID
 *                                              409 STAFF_INVITE_ALREADY_PENDING /
 *                                                STAFF_ALREADY_MEMBER
 *   POST   /pharmacy/staff/invites/{id}/revoke 409 STAFF_INVITE_NOT_PENDING
 *   POST   /pharmacy/staff/invites/accept      404 STAFF_INVITE_NOT_FOUND ·
 *                                              409 NOT_PENDING/EXPIRED ·
 *                                              403 EMAIL_MISMATCH
 *   PATCH  /pharmacy/staff/{memberId}/status   404 member · 409 owner-protected
 *   DELETE /pharmacy/staff/{memberId}          404 member · 409 owner-protected
 *   PATCH  /pharmacy/{id}                      403 cross-pharmacy (PHA-003) ·
 *                                              409 duplicate license_number
 *   PATCH  /pharmacist/profile/me              409 duplicate license_number
 *   POST   /pharmacy/branch                    403 non-owner (PHA-003)
 */

export const STAFF_MESSAGES = {
  invalidEmail: "ایمیل معتبر نیست.",
  inviteAlreadyPending: "برای این ایمیل یک دعوت در انتظار وجود دارد.",
  alreadyMember: "این کاربر از قبل عضو فعال این سازمان است.",
  roleInvalid: "نقش انتخاب‌شده مجاز نیست.",
  inviteNotPending: "این دعوت دیگر در انتظار نیست (مصرف یا لغو شده است).",
  inviteExpired: "مهلت این دعوت تمام شده است.",
  inviteNotFound: "دعوتی با این توکن پیدا نشد.",
  inviteEmailMismatch: "این دعوت متعلق به ایمیل دیگری است.",
  inviteTokenRequired: "وارد کردن توکن دعوت الزامی است.",
  ownerProtected:
    "این عملیات برای عضو مالک مجاز نیست؛ نقش مالک فقط از مسیر انتقال مالکیت تغییر می‌کند.",
  memberNotFound: "عضو پیدا نشد.",
  membershipRequired:
    "فقط داروساز دارای عضویت فعال در داروخانه می‌تواند کارکنان را مدیریت کند.",
  rosterFailed:
    "دریافت فهرست کارکنان ناموفق بود؛ لطفاً دوباره تلاش کنید.",
  actionFailed: "انجام عملیات ناموفق بود؛ لطفاً دوباره تلاش کنید.",
  networkError:
    "ارتباط با سرور قطع شد؛ اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.",
  serverError: "سرور در پردازش این درخواست دچار مشکل شد؛ لطفاً دوباره تلاش کنید.",
};

export const PROFILE_MESSAGES = {
  duplicateLicense: "این شماره پروانه قبلاً ثبت شده است.",
  pharmacySaveFailed: "ذخیرهٔ اطلاعات داروخانه ناموفق بود.",
  profileSaveFailed: "ذخیرهٔ تغییرات پروفایل ناموفق بود.",
  ownerOnlyPharmacy: "فقط مالک داروخانه می‌تواند این اطلاعات را ویرایش کند.",
  ownerOnlyBranch: "فقط مالک داروخانه می‌تواند شعبه ثبت کند.",
  branchSaveFailed: "ثبت شعبه ناموفق بود؛ لطفاً دوباره تلاش کنید.",
  createPharmacyFailed: "ایجاد داروخانه ناموفق بود؛ لطفاً دوباره تلاش کنید.",
  invalidValues: "مقادیر واردشده معتبر نیست؛ لطفاً ورودی‌ها را بررسی کنید.",
  loadFailed: "دریافت اطلاعات پروفایل ناموفق بود.",
  networkError: STAFF_MESSAGES.networkError,
  serverError: STAFF_MESSAGES.serverError,
};

function toNormalized(error) {
  return error?.raw !== undefined ? error : normalizeApiError(error);
}

/**
 * @param {unknown} error raw axios/api error or normalized envelope
 * @returns {{ message: string, correlationId: string|null }}
 */
export function describeStaffError(error) {
  const { code, status, correlation_id: correlationId } = toNormalized(error);
  const reply = (message) => ({ message, correlationId });

  if (status == null) return reply(STAFF_MESSAGES.networkError);
  if (status >= 500) return reply(STAFF_MESSAGES.serverError);

  switch (code) {
    case "STAFF_INVITE_EMAIL_INVALID":
      return reply(STAFF_MESSAGES.invalidEmail);
    case "STAFF_INVITE_ALREADY_PENDING":
      return reply(STAFF_MESSAGES.inviteAlreadyPending);
    case "STAFF_ALREADY_MEMBER":
      return reply(STAFF_MESSAGES.alreadyMember);
    case "STAFF_INVITE_ROLE_INVALID":
      return reply(STAFF_MESSAGES.roleInvalid);
    case "STAFF_INVITE_NOT_PENDING":
      return reply(STAFF_MESSAGES.inviteNotPending);
    case "STAFF_INVITE_EXPIRED":
      return reply(STAFF_MESSAGES.inviteExpired);
    case "STAFF_INVITE_NOT_FOUND":
      return reply(STAFF_MESSAGES.inviteNotFound);
    case "STAFF_INVITE_EMAIL_MISMATCH":
      return reply(STAFF_MESSAGES.inviteEmailMismatch);
    case "STAFF_INVITE_TOKEN_REQUIRED":
      return reply(STAFF_MESSAGES.inviteTokenRequired);
    default:
      break;
  }

  if (status === 404) return reply(STAFF_MESSAGES.memberNotFound);
  if (status === 403) return reply(STAFF_MESSAGES.membershipRequired);
  if (status === 409) return reply(STAFF_MESSAGES.ownerProtected);
  return reply(STAFF_MESSAGES.actionFailed);
}

/**
 * @param {unknown} error
 * @param {"pharmacy"|"profile"|"branch"|"create-pharmacy"} context
 * @returns {{ message: string, correlationId: string|null }}
 */
export function describeProfileSaveError(error, context = "pharmacy") {
  const { code, status, correlation_id: correlationId } = toNormalized(error);
  const reply = (message) => ({ message, correlationId });

  if (status == null) return reply(PROFILE_MESSAGES.networkError);
  if (status >= 500) return reply(PROFILE_MESSAGES.serverError);
  // A duplicate license_number is the ONE 409 both license surfaces share
  // (pharmacy + pharmacist profile) — the message must never leak WHICH
  // pharmacy owns the license.
  if (status === 409 || code === "CONFLICT")
    return reply(PROFILE_MESSAGES.duplicateLicense);
  if (status === 403)
    return reply(
      context === "branch"
        ? PROFILE_MESSAGES.ownerOnlyBranch
        : PROFILE_MESSAGES.ownerOnlyPharmacy,
    );
  if (status === 400) return reply(PROFILE_MESSAGES.invalidValues);

  if (context === "branch") return reply(PROFILE_MESSAGES.branchSaveFailed);
  if (context === "profile") return reply(PROFILE_MESSAGES.profileSaveFailed);
  if (context === "create-pharmacy")
    return reply(PROFILE_MESSAGES.createPharmacyFailed);
  return reply(PROFILE_MESSAGES.pharmacySaveFailed);
}
