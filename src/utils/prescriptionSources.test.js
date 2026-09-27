import {
  blankLine,
  dedupeLines,
  deriveRecentMedications,
  existingMedicationIds,
  findPreviousValues,
  makeLine,
  prescriptionItemToLine,
  rowToLines,
  templateItemToLine,
} from "./prescriptionSources";

/**
 * نگاشت منبع‌ها — §12، §16، §19، §20.
 *
 * این توابع خالص‌اند و سه قرارداد را پین می‌کنند: (۱) هر منبع فقط «خط جدید»
 * می‌سازد (هیچ رکورد موجودی تغییر نمی‌کند)، (۲) فقط فیلدهای ماندگار کپی
 * می‌شوند، (۳) «داروهای اخیر» و «مقادیر قبلی» از تاریخچهٔ واقعی همان بیمار
 * مشتق می‌شوند، بدون امتیازدهی یا رتبه‌بندی.
 */
describe("prescriptionSources (pure copy-source mapping)", () => {
  it("builds a blank line with exactly the form's shape", () => {
    expect(blankLine()).toEqual({
      medication: null,
      medicationId: "",
      medicationName: "",
      dosage: "",
      quantity: "",
      duration: "",
      instructions: "",
      customName: "",
    });
  });

  it("makeLine refuses to invent a medication (no id ⇒ no line)", () => {
    expect(makeLine({ medicationId: "", medicationName: "x" })).toBeNull();
    expect(makeLine({})).toBeNull();
    expect(makeLine({ medicationId: "m1" })).toEqual(
      expect.objectContaining({ medicationId: "m1", medication: { medication_id: "m1", name: "داروی انتخاب‌شده" } }),
    );
  });

  it("template items map to lines with only the persisted fields", () => {
    const line = templateItemToLine({
      medication_id: "m1",
      medication_name: "متفورمین",
      custom_name: "نام سفارشی",
      dosage: "1 tab",
      quantity: 30,
      duration: "۳۰ روز",
      instructions: "بعد از غذا",
      // Not persisted anywhere: must never travel into a draft.
      frequency_per_day: 2,
      suggested_times: ["08:00"],
    });
    expect(line).toEqual({
      medication: { medication_id: "m1", name: "متفورمین" },
      medicationId: "m1",
      medicationName: "متفورمین",
      customName: "نام سفارشی",
      dosage: "1 tab",
      quantity: "30",
      duration: "۳۰ روز",
      instructions: "بعد از غذا",
    });
    expect(line).not.toHaveProperty("frequency_per_day");
    expect(line).not.toHaveProperty("suggested_times");
  });

  it("prescription items map to lines and tolerate null values", () => {
    const line = prescriptionItemToLine({
      medication_id: "m2",
      medication_name: null,
      custom_name: "قرص شب",
      dosage: null,
      quantity: 10,
      duration: null,
      instructions: null,
      is_filled: true,
      filled_quantity: 10,
    });
    expect(line).toEqual(
      expect.objectContaining({
        medicationId: "m2",
        medicationName: "",
        customName: "قرص شب",
        dosage: "",
        quantity: "10",
      }),
    );
    expect(line).not.toHaveProperty("is_filled");
    expect(prescriptionItemToLine(null)).toBeNull();
  });

  it("rowToLines keeps order and skips unusable items", () => {
    const lines = rowToLines(
      { items: [{ medication_id: "m1" }, null, { dosage: "x" }, { medication_id: "m2" }] },
      templateItemToLine,
    );
    expect(lines.map((l) => l.medicationId)).toEqual(["m1", "m2"]);
    expect(rowToLines({}, templateItemToLine)).toEqual([]);
  });

  it("dedupeLines keeps the FIRST occurrence and reports the drop (backend rejects duplicates)", () => {
    const { kept, dropped } = dedupeLines([
      makeLine({ medicationId: "m1", dosage: "1 tab", quantity: 30 }),
      makeLine({ medicationId: "m2", dosage: "1 tab", quantity: 30 }),
      makeLine({ medicationId: "m1", dosage: "2 tabs", quantity: 60 }),
    ]);
    expect(kept.map((l) => l.medicationId)).toEqual(["m1", "m2"]);
    expect(kept[0].dosage).toBe("1 tab");
    expect(dropped).toHaveLength(1);
    expect(dedupeLines(null)).toEqual({ kept: [], dropped: [] });
  });

  it("existingMedicationIds exposes the ids already in the draft", () => {
    const ids = existingMedicationIds([
      { medicationId: "m1" },
      { medicationId: "" },
      null,
      { medicationId: "m2" },
    ]);
    expect(ids.has("m1")).toBe(true);
    expect(ids.has("m2")).toBe(true);
    expect(ids.has("")).toBe(false);
  });

  describe("deriveRecentMedications (§19 — explicit history, never a recommendation)", () => {
    const rows = [
      {
        prescription_id: "rx-1",
        created_at: "2026-08-01T10:00:00.000Z",
        prescription_date: "2026-08-01",
        items: [
          { medication_id: "m1", medication_name: "متفورمین", dosage: "1 tab", quantity: 30 },
          { medication_id: "m2", medication_name: "آملودیپین", dosage: "1 tab", quantity: 30 },
        ],
      },
      {
        prescription_id: "rx-2",
        created_at: "2026-09-01T10:00:00.000Z",
        prescription_date: "2026-09-01",
        items: [
          { medication_id: "m1", medication_name: "متفورمین", dosage: "2 tabs", quantity: 60 },
        ],
      },
    ];

    it("returns one entry per medication, newest occurrence first, with that occurrence's values", () => {
      const recent = deriveRecentMedications(rows);
      expect(recent).toHaveLength(2);
      expect(recent[0].medicationId).toBe("m1");
      expect(recent[0].dosage).toBe("2 tabs");
      expect(recent[0].quantity).toBe(60);
      expect(recent[0].prescriptionId).toBe("rx-2");
      expect(recent[1].medicationId).toBe("m2");
    });

    it("never scores, ranks by frequency or invents an entry", () => {
      const recent = deriveRecentMedications(rows);
      recent.forEach((entry) => {
        expect(entry).not.toHaveProperty("score");
        expect(entry).not.toHaveProperty("rank");
        expect(entry).not.toHaveProperty("recommended");
      });
      expect(deriveRecentMedications([])).toEqual([]);
      expect(deriveRecentMedications(null)).toEqual([]);
    });

    it("skips rows/items without a real medication id", () => {
      expect(
        deriveRecentMedications([{ items: [{ medication_name: "بدون شناسه" }] }]),
      ).toEqual([]);
    });
  });

  describe("findPreviousValues (§20 — factual, pharmacist's own history)", () => {
    const rows = [
      {
        prescription_id: "rx-1",
        prescription_date: "2026-08-01",
        status: "FILLED",
        items: [{ medication_id: "m1", dosage: "1 tab", quantity: 30, duration: "۳۰ روز", instructions: "" }],
      },
      {
        prescription_id: "rx-2",
        prescription_date: "2026-09-01",
        status: "PENDING",
        items: [{ medication_id: "m1", dosage: "2 tabs", quantity: 60, duration: null, instructions: "شب" }],
      },
      {
        prescription_id: "rx-3",
        prescription_date: "2026-09-05",
        items: [{ medication_id: "m9", dosage: "x", quantity: 1 }],
      },
    ];

    it("returns only this medication's previous values, most recent first", () => {
      const values = findPreviousValues(rows, "m1");
      expect(values).toHaveLength(2);
      expect(values[0].prescriptionId).toBe("rx-2");
      expect(values[0].dosage).toBe("2 tabs");
      expect(values[1].prescriptionId).toBe("rx-1");
    });

    it("is empty (never a guess) for a medication with no history", () => {
      expect(findPreviousValues(rows, "m404")).toEqual([]);
      expect(findPreviousValues(rows, "")).toEqual([]);
      expect(findPreviousValues([], "m1")).toEqual([]);
    });

    it("carries no advice-like field", () => {
      findPreviousValues(rows, "m1").forEach((value) => {
        expect(Object.keys(value).sort()).toEqual([
          "dosage",
          "duration",
          "instructions",
          "prescriptionDate",
          "prescriptionId",
          "quantity",
          "status",
        ]);
      });
    });
  });
});
