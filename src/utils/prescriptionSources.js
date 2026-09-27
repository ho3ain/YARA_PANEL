/**
 * QUICK PRESCRIPTION — pure mapping between the REAL server shapes and the
 * create form's line shape (§12, §16, §20).
 *
 * Every source (template, previous prescription, recent medication, favorite)
 * is only ever a COPY-SOURCE: these helpers build brand-new draft lines and
 * never mutate or re-submit anything that already exists (§13, §16, §17).
 *
 * Only fields the prescription schema actually persists are carried over —
 * dosage, quantity, duration, instructions (+ custom name). The legacy
 * frequency_per_day / duration_days / suggested_times fields have no database
 * column, so they are never read, shown or round-tripped.
 */

/** The form's line shape (mirrors `emptyItem()` in the create page). */
export const blankLine = () => ({
  medication: null,
  medicationId: "",
  medicationName: "",
  dosage: "",
  quantity: "",
  duration: "",
  instructions: "",
  customName: "",
});

const str = (value) => (value === null || value === undefined ? "" : String(value));

/** Build a line from a medication id + display name + optional values. */
export function makeLine({
  medicationId,
  medicationName = "",
  dosage = "",
  quantity = "",
  duration = "",
  instructions = "",
  customName = "",
}) {
  if (!medicationId) return null;
  return {
    medication: {
      medication_id: medicationId,
      name: medicationName || customName || "داروی انتخاب‌شده",
    },
    medicationId,
    medicationName: str(medicationName),
    dosage: str(dosage),
    quantity: str(quantity),
    duration: str(duration),
    instructions: str(instructions),
    customName: str(customName),
  };
}

/** Template item (`PrescriptionTemplateItem`) → draft line. */
export function templateItemToLine(item) {
  if (!item?.medication_id) return null;
  return makeLine({
    medicationId: item.medication_id,
    medicationName: item.medication_name ?? "",
    customName: item.custom_name ?? "",
    dosage: item.dosage ?? "",
    quantity: item.quantity ?? "",
    duration: item.duration ?? "",
    instructions: item.instructions ?? "",
  });
}

/** Prescription item (`PharmacyPrescriptionItemRow`) → draft line. */
export function prescriptionItemToLine(item) {
  if (!item?.medication_id) return null;
  return makeLine({
    medicationId: item.medication_id,
    medicationName: item.medication_name ?? "",
    customName: item.custom_name ?? "",
    dosage: item.dosage ?? "",
    quantity: item.quantity ?? "",
    duration: item.duration ?? "",
    instructions: item.instructions ?? "",
  });
}

/** A whole template / prescription row → ordered draft lines. */
export function rowToLines(row, mapper) {
  const items = Array.isArray(row?.items) ? row.items : [];
  return items.map(mapper).filter(Boolean);
}

/**
 * The frontend duplicate guard: the backend rejects a prescription containing
 * the same medication twice (400), so a copied source is de-duplicated here —
 * the FIRST occurrence wins and the drop is reported so the UI can say it.
 */
export function dedupeLines(lines) {
  const seen = new Set();
  const kept = [];
  const dropped = [];
  (Array.isArray(lines) ? lines : []).forEach((line) => {
    if (!line?.medicationId) return;
    if (seen.has(line.medicationId)) {
      dropped.push(line);
      return;
    }
    seen.add(line.medicationId);
    kept.push(line);
  });
  return { kept, dropped };
}

/** Medication ids already present in the current draft (for the same guard). */
export function existingMedicationIds(lines) {
  return new Set(
    (Array.isArray(lines) ? lines : [])
      .map((line) => line?.medicationId)
      .filter(Boolean),
  );
}

/**
 * "Recently used medications" for ONE patient, derived from this pharmacist's
 * own submitted prescriptions (§19). Nothing is inferred or scored: the list is
 * simply what this pharmacist previously wrote for this connected patient,
 * most recent first, with the values from that latest occurrence.
 */
export function deriveRecentMedications(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const byMedication = new Map();

  list.forEach((row) => {
    const when = Date.parse(row?.created_at ?? row?.prescription_date ?? "") || 0;
    (Array.isArray(row?.items) ? row.items : []).forEach((item) => {
      if (!item?.medication_id) return;
      const current = byMedication.get(item.medication_id);
      if (!current || when >= current.lastUsedAt) {
        byMedication.set(item.medication_id, {
          medicationId: item.medication_id,
          medicationName: item.medication_name ?? item.custom_name ?? "",
          customName: item.custom_name ?? "",
          dosage: item.dosage ?? "",
          quantity: item.quantity ?? "",
          duration: item.duration ?? "",
          instructions: item.instructions ?? "",
          lastUsedAt: when,
          prescriptionId: row?.prescription_id ?? null,
          prescriptionDate: row?.prescription_date ?? null,
        });
      }
    });
  });

  return [...byMedication.values()].sort((a, b) => b.lastUsedAt - a.lastUsedAt);
}

/**
 * §20 — the values this pharmacist previously used for ONE medication in ONE
 * patient's history. Purely factual ("قبلاً برای این بیمار ثبت شده"), never a
 * suggestion, never ranked, and it never pre-fills silently.
 */
export function findPreviousValues(rows, medicationId) {
  if (!medicationId) return [];
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const item = (Array.isArray(row?.items) ? row.items : []).find(
        (i) => i?.medication_id === medicationId,
      );
      if (!item) return null;
      return {
        prescriptionId: row?.prescription_id ?? null,
        prescriptionDate: row?.prescription_date ?? null,
        status: row?.status ?? null,
        dosage: item.dosage ?? "",
        quantity: item.quantity ?? "",
        duration: item.duration ?? "",
        instructions: item.instructions ?? "",
      };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        Date.parse(b.prescriptionDate ?? "") - Date.parse(a.prescriptionDate ?? ""),
    );
}
