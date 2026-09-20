/**
 * The REAL prescription status vocabulary — pinned by the DB CHECK
 * constraint `CHK_prescription_status_valid` on pharmacy.prescriptions:
 *   PENDING | ACCEPTED | REJECTED | CONVERTED | CANCELLED | EXPIRED | FILLED
 *
 * Phase-2 evidence note: the mission text once listed `partially_filled` —
 * that status does NOT exist in the database and is implemented nowhere, so
 * it is deliberately absent here (the backend enum is the source of truth;
 * inventing a status would be a fabricated capability). The same list backs
 * the status filter, the row chip and the detail page — one vocabulary, one
 * place.
 */
export const PRESCRIPTION_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "CONVERTED",
  "CANCELLED",
  "EXPIRED",
  "FILLED",
];

export const PRESCRIPTION_STATUS_LABELS = {
  PENDING: "در انتظار",
  ACCEPTED: "پذیرفته‌شده",
  REJECTED: "ردشده",
  CONVERTED: "تبدیل‌شده",
  CANCELLED: "لغوشده",
  EXPIRED: "منقضی‌شده",
  FILLED: "تحویل‌شده",
};

/**
 * Honest label for ANY status value: known statuses get their Persian label;
 * an unknown value renders the raw token instead of a fabricated translation
 * (the UI never claims a meaning it cannot verify).
 */
export function prescriptionStatusLabel(status) {
  if (!status) return "نامشخص";
  return PRESCRIPTION_STATUS_LABELS[status] ?? String(status);
}
