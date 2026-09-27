/**
 * QUICK PRESCRIPTION — the local draft store (§18).
 *
 * HARD RULES this module exists to enforce:
 *  - A draft is a LOCAL WORKING COPY in this browser only. It is NEVER sent to
 *    the backend, never synced, and it is not a prescription (§13, §18).
 *  - Storage is keyed by the signed-in user AND the selected patient, so one
 *    pharmacist's drafts can never leak into another account's session and a
 *    draft can never be attached to the wrong patient (§56).
 *  - Only fields the prescription schema actually persists are stored: the
 *    medication reference plus dosage / quantity / duration / instructions
 *    (+ the optional custom name). Nothing else is round-tripped, so a restored
 *    draft can never imply data the backend does not keep.
 *  - Every storage access is guarded: private mode, a full quota or a corrupt
 *    payload degrade to "no draft" — the form keeps working (§54: a failed
 *    productivity feature must not block prescribing).
 */

const PREFIX = "salamat:rx-draft";
const VERSION = 1;
/** Drafts older than this are ignored (and swept) — they are not history. */
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const DRAFT_STORAGE_LABEL = "ذخیرهٔ محلی در این مرورگر";

/** The draft key: user-scoped AND patient-scoped, never global. */
export function draftKey(userId, patientRef) {
  return `${PREFIX}:v${VERSION}:${userId ?? "anonymous"}:${patientRef ?? "no-patient"}`;
}

const hasStorage = () => {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
};

/** Whitelist of item fields a draft may carry (persisted columns only). */
const ITEM_FIELDS = [
  "medicationId",
  "medicationName",
  "dosage",
  "quantity",
  "duration",
  "instructions",
  "customName",
];

/**
 * Normalize stored lines. Anything unparsable is dropped rather than trusted;
 * the medication object is rebuilt as the minimal selector value so a restored
 * line still shows its real catalog identity.
 */
export function sanitizeDraftItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const clean = ITEM_FIELDS.reduce((acc, field) => {
        const value = item[field];
        acc[field] = typeof value === "string" || typeof value === "number" ? value : "";
        return acc;
      }, {});
      if (!clean.medicationId) return null;
      const medicationId = String(clean.medicationId);
      const name = String(clean.medicationName || "").trim();
      return {
        ...clean,
        medicationId,
        medicationName: name,
        quantity: clean.quantity === "" ? "" : String(clean.quantity),
        // The selector's controlled value: id + display name only.
        medication: { medication_id: medicationId, name: name || "داروی انتخاب‌شده" },
      };
    })
    .filter(Boolean);
}

/**
 * Read the draft for (user, patient). Returns null when there is none, when it
 * expired, or when storage is unavailable — callers treat null as "start fresh".
 */
export function loadDraft(userId, patientRef, now = Date.now()) {
  if (!hasStorage() || !patientRef) return null;
  let raw;
  try {
    raw = window.localStorage.getItem(draftKey(userId, patientRef));
  } catch {
    return null;
  }
  if (!raw) return null;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clearDraft(userId, patientRef); // corrupt payload: drop it, never guess
    return null;
  }
  if (!parsed || parsed.version !== VERSION) {
    clearDraft(userId, patientRef);
    return null;
  }
  const savedAt = Number(parsed.savedAt) || 0;
  if (!savedAt || now - savedAt > DRAFT_TTL_MS) {
    clearDraft(userId, patientRef);
    return null;
  }

  const items = sanitizeDraftItems(parsed.items);
  if (items.length === 0) {
    clearDraft(userId, patientRef);
    return null;
  }

  return {
    savedAt,
    source: typeof parsed.source === "string" ? parsed.source : "manual",
    notes: typeof parsed.notes === "string" ? parsed.notes : "",
    prescriptionDate: typeof parsed.prescriptionDate === "string" ? parsed.prescriptionDate : "",
    doctorName: typeof parsed.doctorName === "string" ? parsed.doctorName : "",
    doctorLicense: typeof parsed.doctorLicense === "string" ? parsed.doctorLicense : "",
    items,
  };
}

/**
 * Persist the working copy. Returns `{ saved: boolean, error?: string }` so the
 * UI can say honestly when autosave could not run (quota / private mode) —
 * it never pretends a draft was stored.
 */
export function saveDraft(userId, patientRef, draft, now = Date.now()) {
  if (!hasStorage() || !patientRef) return { saved: false };
  const items = sanitizeDraftItems(draft?.items);
  if (items.length === 0) {
    // Nothing worth storing: an empty draft is not a draft.
    clearDraft(userId, patientRef);
    return { saved: false };
  }
  const payload = {
    version: VERSION,
    savedAt: now,
    source: draft?.source ?? "manual",
    notes: draft?.notes ?? "",
    prescriptionDate: draft?.prescriptionDate ?? "",
    doctorName: draft?.doctorName ?? "",
    doctorLicense: draft?.doctorLicense ?? "",
    items: items.map((item) => ({
      medicationId: item.medicationId,
      medicationName: item.medicationName,
      dosage: item.dosage,
      quantity: item.quantity,
      duration: item.duration,
      instructions: item.instructions,
      ...(item.customName ? { customName: item.customName } : {}),
    })),
  };
  try {
    window.localStorage.setItem(draftKey(userId, patientRef), JSON.stringify(payload));
    return { saved: true };
  } catch (error) {
    return {
      saved: false,
      error:
        error?.name === "QuotaExceededError"
          ? "فضای ذخیره‌سازی این مرورگر پر است؛ پیش‌نویس ذخیره نشد."
          : "ذخیرهٔ پیش‌نویس در این مرورگر ممکن نشد.",
    };
  }
}

/** Drop one draft (after a successful submit or an explicit "start over"). */
export function clearDraft(userId, patientRef) {
  if (!hasStorage() || !patientRef) return false;
  try {
    window.localStorage.removeItem(draftKey(userId, patientRef));
    return true;
  } catch {
    return false;
  }
}

/** Sweep this user's expired drafts (housekeeping; never touches other users). */
export function sweepExpiredDrafts(userId, now = Date.now()) {
  if (!hasStorage() || !userId) return 0;
  const userPrefix = `${PREFIX}:v${VERSION}:${userId}:`;
  let removed = 0;
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(userPrefix)) keys.push(key);
    }
    keys.forEach((key) => {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) || "null");
        const savedAt = Number(parsed?.savedAt) || 0;
        if (!savedAt || now - savedAt > DRAFT_TTL_MS) {
          window.localStorage.removeItem(key);
          removed += 1;
        }
      } catch {
        window.localStorage.removeItem(key);
        removed += 1;
      }
    });
  } catch {
    return removed;
  }
  return removed;
}

/** Turn a stored/derived draft into form-ready rows (used by "restore"). */
export function draftToFormItems(draft) {
  return sanitizeDraftItems(draft?.items);
}
