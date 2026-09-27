import {
  DRAFT_TTL_MS,
  clearDraft,
  draftKey,
  draftToFormItems,
  loadDraft,
  sanitizeDraftItems,
  saveDraft,
  sweepExpiredDrafts,
} from "./prescriptionDraft";

/**
 * پیش‌نویس محلی — §18.
 *
 * این ماژول تنها جایی است که پیش‌نویس ذخیره می‌شود، بنابراین سه چیز باید پین
 * شود: (۱) کلید همیشه کاربر+بیمار است (هرگز سراسری)، (۲) فقط فیلدهای واقعاً
 * ماندگار رفت‌وبرگشت می‌شوند، (۳) هر خرابی حافظه/داده به «بدون پیش‌نویس»
 * تبدیل می‌شود نه خطا.
 */
describe("prescriptionDraft (local-only working copy)", () => {
  const USER = "u-1";
  const PATIENT = "p-1";

  beforeEach(() => window.localStorage.clear());

  it("keys the draft by user AND patient — never globally", () => {
    expect(draftKey(USER, PATIENT)).toContain(USER);
    expect(draftKey(USER, PATIENT)).toContain(PATIENT);
    expect(draftKey(USER, PATIENT)).not.toBe(draftKey("u-2", PATIENT));
    expect(draftKey(USER, PATIENT)).not.toBe(draftKey(USER, "p-2"));
  });

  it("round-trips only the persisted fields", () => {
    const result = saveDraft(USER, PATIENT, {
      source: "template",
      notes: "یادداشت",
      prescriptionDate: "2026-09-20",
      doctorName: "دکتر",
      doctorLicense: "۱۲۳",
      items: [
        {
          medicationId: "m1",
          medicationName: "متفورمین",
          dosage: "1 tab",
          quantity: 30,
          duration: "۳۰ روز",
          instructions: "بعد از غذا",
          customName: "نام سفارشی",
          // Fields with NO database column must not survive the round trip.
          frequency_per_day: 2,
          suggested_times: ["08:00"],
          duration_days: 30,
          patient_id: "p-1",
        },
      ],
    });
    expect(result.saved).toBe(true);

    const draft = loadDraft(USER, PATIENT);
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0]).toEqual({
      medicationId: "m1",
      medicationName: "متفورمین",
      dosage: "1 tab",
      quantity: "30",
      duration: "۳۰ روز",
      instructions: "بعد از غذا",
      customName: "نام سفارشی",
      medication: { medication_id: "m1", name: "متفورمین" },
    });
    expect(draft.items[0]).not.toHaveProperty("frequency_per_day");
    expect(draft.items[0]).not.toHaveProperty("suggested_times");
    expect(draft.items[0]).not.toHaveProperty("patient_id");
    expect(draft.notes).toBe("یادداشت");
  });

  it("never stores an empty draft and clears a previous one instead", () => {
    saveDraft(USER, PATIENT, {
      items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "1" }],
    });
    expect(loadDraft(USER, PATIENT)).not.toBeNull();

    const result = saveDraft(USER, PATIENT, { items: [{ medicationId: "", dosage: "" }] });
    expect(result.saved).toBe(false);
    expect(loadDraft(USER, PATIENT)).toBeNull();
  });

  it("is patient-scoped on read: another patient's draft is invisible", () => {
    saveDraft(USER, PATIENT, {
      items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "1" }],
    });
    expect(loadDraft(USER, "p-2")).toBeNull();
    expect(loadDraft("u-2", PATIENT)).toBeNull();
  });

  it("expires old drafts instead of resurrecting stale work", () => {
    const old = Date.now() - DRAFT_TTL_MS - 60_000;
    saveDraft(
      USER,
      PATIENT,
      { items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "1" }] },
      old,
    );
    expect(loadDraft(USER, PATIENT)).toBeNull();
    // The expired payload is removed from storage, not left behind.
    expect(window.localStorage.getItem(draftKey(USER, PATIENT))).toBeNull();
  });

  it("treats a corrupt payload as «no draft» and cleans it up", () => {
    window.localStorage.setItem(draftKey(USER, PATIENT), "{not json");
    expect(loadDraft(USER, PATIENT)).toBeNull();
    expect(window.localStorage.getItem(draftKey(USER, PATIENT))).toBeNull();
  });

  it("ignores a draft written by another schema version", () => {
    window.localStorage.setItem(
      draftKey(USER, PATIENT),
      JSON.stringify({ version: 99, savedAt: Date.now(), items: [{ medicationId: "m1" }] }),
    );
    expect(loadDraft(USER, PATIENT)).toBeNull();
  });

  it("clearDraft removes exactly this user+patient draft", () => {
    saveDraft(USER, PATIENT, {
      items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "1" }],
    });
    saveDraft(USER, "p-2", {
      items: [{ medicationId: "m2", medicationName: "y", dosage: "1", quantity: "1" }],
    });

    expect(clearDraft(USER, PATIENT)).toBe(true);
    expect(loadDraft(USER, PATIENT)).toBeNull();
    expect(loadDraft(USER, "p-2")).not.toBeNull();
  });

  it("sweeps only this user's expired drafts", () => {
    const old = Date.now() - DRAFT_TTL_MS - 1000;
    saveDraft(USER, PATIENT, { items: [{ medicationId: "m1", dosage: "1", quantity: "1" }] }, old);
    saveDraft("u-2", PATIENT, { items: [{ medicationId: "m2", dosage: "1", quantity: "1" }] }, old);
    saveDraft(USER, "p-3", {
      items: [{ medicationId: "m3", dosage: "1", quantity: "1" }],
    });

    expect(sweepExpiredDrafts(USER)).toBe(1);
    // Another user's expired draft is NOT this user's business: still on disk.
    expect(window.localStorage.getItem(draftKey("u-2", PATIENT))).not.toBeNull();
    // The user's own FRESH draft survives the sweep.
    expect(window.localStorage.getItem(draftKey(USER, "p-3"))).not.toBeNull();
    expect(loadDraft(USER, "p-3")).not.toBeNull();
  });

  it("sanitizeDraftItems drops unusable rows and rebuilds the selector value", () => {
    const items = sanitizeDraftItems([
      null,
      "string",
      { dosage: "1 tab" }, // no medication id ⇒ unusable
      { medicationId: "m1", medicationName: "", dosage: "1", quantity: 5 },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].medication).toEqual({
      medication_id: "m1",
      name: "داروی انتخاب‌شده",
    });
    expect(items[0].quantity).toBe("5");
  });

  it("draftToFormItems returns form-ready rows", () => {
    const rows = draftToFormItems({
      items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "2" }],
    });
    expect(rows[0]).toEqual(
      expect.objectContaining({ medicationId: "m1", dosage: "1", quantity: "2" }),
    );
  });

  it("reports honestly when storage refuses the write (quota / private mode)", () => {
    const error = new Error("quota");
    error.name = "QuotaExceededError";
    jest.spyOn(window.localStorage.__proto__, "setItem").mockImplementationOnce(() => {
      throw error;
    });

    const result = saveDraft(USER, PATIENT, {
      items: [{ medicationId: "m1", medicationName: "x", dosage: "1", quantity: "1" }],
    });
    expect(result.saved).toBe(false);
    expect(result.error).toMatch(/فضای ذخیره‌سازی این مرورگر پر است/);
  });

  it("does nothing at all without a patient (a draft always belongs to one)", () => {
    expect(saveDraft(USER, "", { items: [{ medicationId: "m1" }] }).saved).toBe(false);
    expect(loadDraft(USER, "")).toBeNull();
    expect(clearDraft(USER, "")).toBe(false);
  });
});
