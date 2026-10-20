import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import BookmarkAddOutlinedIcon from "@mui/icons-material/BookmarkAddOutlined";
import { Link as RouterLink, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import {
  useCreatePrescriptionMutation,
  useMedicationInteractionCheck,
  usePatientPrescriptionHistory,
  usePharmacyConnections,
} from "../../api/hooks";
import MedicationSelector from "../../components/medications/MedicationSelector";
import DrugInteractionAlert from "../../components/medications/DrugInteractionAlert";
import StartWithPanel from "../../components/prescriptions/StartWithPanel";
import PreviousValueHints from "../../components/prescriptions/PreviousValueHints";
import ReviewStep from "../../components/prescriptions/ReviewStep";
import SaveTemplateDialog from "../../components/prescriptions/SaveTemplateDialog";
import {
  DRAFT_STORAGE_LABEL,
  clearDraft,
  draftToFormItems,
  loadDraft,
  saveDraft,
  sweepExpiredDrafts,
} from "../../utils/prescriptionDraft";
import {
  dedupeLines,
  existingMedicationIds,
  findPreviousValues,
} from "../../utils/prescriptionSources";

/**
 * ثبت نسخه — QUICK PRESCRIPTION (بهره‌وری، نه توصیهٔ بالینی).
 *
 * جریان: انتخاب بیمار (دست‌نخورده) → «شروع با» (قالب / نسخهٔ قبلی همین بیمار /
 * داروهای اخیر و علاقه‌مندی‌ها / خالی) → ویرایش خطوط → بازبینی → ثبت از همان
 * مسیر همیشگی.
 *
 * REAL-DATA RULES this page lives by (بدون تغییر نسبت به قبل):
 *  - بیماران فقط از فهرست اتصالات ACTIVE همین داروخانه انتخاب می‌شوند؛ سرور هم
 *    همان قاعده را با 404 PATIENT_NOT_CONNECTABLE اجرایی می‌کند.
 *  - فقط فیلدهایی که واقعاً ذخیره می‌شوند پیشنهاد/کپی می‌شوند (دوز، مقدار، مدت،
 *    دستور مصرف). frequency_per_day/suggested_times ستون دیتابیس ندارند.
 *  - داروی تکراری در یک نسخه پذیرفته نمی‌شود (بک‌اند ۴۰۰ می‌دهد؛ UI از قبل
 *    صادقانه می‌گوید و هنگام کپی یک منبع، ردیف تکراری حذف و اعلام می‌شود).
 *  - بررسی تداخل از موتور واقعی می‌آید؛ خطا هرگز «بدون تداخل» نشان داده نمی‌شود.
 *  - ارسال با idempotency_key محافظت می‌شود؛ کلید با تغییر بیمار/منبع تازه
 *    می‌شود تا پاسخ یک نسخهٔ دیگر هرگز جای این نسخه برنگردد.
 *
 * قواعد جدید این فاز:
 *  - پیش‌نویس فقط در همین مرورگر ذخیره می‌شود (کلید‌خورده به کاربر + بیمار)،
 *    هرگز به بک‌اند نمی‌رود و پس از ثبت موفق پاک می‌شود (§18).
 *  - نسخه‌های ثبت‌شده تغییرناپذیرند؛ «استفادهٔ مجدد» فقط پیش‌نویس جدید می‌سازد
 *    (§16، §17).
 *  - مقادیر قبلی با واژگان خنثا نشان داده می‌شوند و کپی‌کردنشان اقدام صریح
 *    داروساز است؛ هیچ توصیه/دوز پیشنهادی ساخته نمی‌شود (§20، §53).
 */

const faNum = (n) => Number(n).toLocaleString("fa-IR");

function todayISO() {
  const now = new Date();
  const pad = (v) => String(v).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback (older environments): still unique enough for a client-side key.
  return `rx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const faTime = (ts) => {
  if (!ts) return "";
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
};

const emptyItem = () => ({
  medication: null,
  medicationId: "",
  medicationName: "",
  dosage: "",
  quantity: "",
  duration: "",
  instructions: "",
  customName: "",
});

/** One medication row + its own connection-gated interaction check. */
function ItemRow({
  item,
  index,
  patientId,
  itemError,
  canRemove,
  previousValues,
  onApplyPrevious,
  onChange,
  onRemove,
  rowRef,
}) {
  const check = useMedicationInteractionCheck(patientId, item.medicationId);

  return (
    <Paper
      ref={rowRef}
      tabIndex={-1}
      className="p-4 mb-4"
      data-testid={`item-row-${index}`}
      sx={{ border: 1, borderColor: "divider", outline: "none", "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" } }}
    >
      <Stack spacing={2}>
        <Stack spacing={2} direction={{ xs: "column", md: "row" }} alignItems="flex-start">
          <Box sx={{ flex: 2, minWidth: 220 }}>
            <MedicationSelector
              value={item.medication}
              onChange={(medication) => onChange(index, "medication", medication)}
              error={itemError?.medication}
            />
          </Box>

          <TextField
            label="دوز"
            required
            value={item.dosage}
            onChange={(e) => onChange(index, "dosage", e.target.value)}
            error={Boolean(itemError?.dosage)}
            helperText={itemError?.dosage}
            sx={{ flex: 1, minWidth: 120 }}
          />

          <TextField
            label="مقدار"
            required
            type="number"
            inputProps={{ min: 1, step: 1, "aria-label": `مقدار داروی ردیف ${faNum(index + 1)}` }}
            value={item.quantity}
            onChange={(e) => onChange(index, "quantity", e.target.value)}
            error={Boolean(itemError?.quantity)}
            helperText={itemError?.quantity}
            sx={{ flex: 1, minWidth: 100 }}
          />

          <TextField
            label="مدت مصرف"
            value={item.duration}
            onChange={(e) => onChange(index, "duration", e.target.value)}
            sx={{ flex: 1, minWidth: 120 }}
          />

          <TextField
            label="دستور مصرف"
            value={item.instructions}
            onChange={(e) => onChange(index, "instructions", e.target.value)}
            sx={{ flex: 2, minWidth: 160 }}
          />

          {canRemove && (
            <Button
              color="error"
              variant="text"
              startIcon={<DeleteIcon />}
              onClick={() => onRemove(index)}
              aria-label={`حذف داروی ردیف ${faNum(index + 1)}`}
              sx={{ minWidth: "auto", mt: { md: 1 } }}
            >
              حذف
            </Button>
          )}
        </Stack>

        {/* §20 — this pharmacist's own previous values for this medication. */}
        <PreviousValueHints
          values={previousValues}
          disabled={false}
          onApply={(value) => onApplyPrevious(index, value)}
        />

        <DrugInteractionAlert
          hasPatient={Boolean(patientId)}
          hasMedication={Boolean(item.medicationId)}
          isPending={check.isFetching || check.isPending}
          isError={check.isError}
          interactions={check.data?.interactions}
        />
      </Stack>
    </Paper>
  );
}

export default function CreatePrescriptionPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const draftUserId = user?.user_id ?? "anonymous";

  const [patientId, setPatientId] = useState("");
  const [prescriptionDate, setPrescriptionDate] = useState(todayISO());
  const [doctorName, setDoctorName] = useState("");
  const [doctorLicense, setDoctorLicense] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([emptyItem()]);
  const [errors, setErrors] = useState({ items: [] });
  const [formError, setFormError] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);

  // QUICK PRESCRIPTION state.
  const [step, setStep] = useState("edit"); // "edit" | "review"
  const [sourceInfo, setSourceInfo] = useState(null);
  const [draftNotice, setDraftNotice] = useState(null);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);

  const rowRefs = useRef([]);
  const reviewHeadingRef = useRef(null);
  const restoreTriedFor = useRef(new Set());
  const autosaveTimer = useRef(null);

  const connections = usePharmacyConnections("active");
  const createMutation = useCreatePrescriptionMutation();
  const history = usePatientPrescriptionHistory(patientId, { limit: 20 });

  const connectionRows = Array.isArray(connections.data) ? connections.data : [];
  const selectablePatients = connectionRows.filter((row) => row.patient_id);
  const selectedConnection = selectablePatients.find((row) => row.patient_id === patientId);
  const patientRef = selectedConnection?.patient_ref ?? "";
  const historyRows = useMemo(
    () => (Array.isArray(history.data) ? history.data : []),
    [history.data],
  );

  const focusFirstRow = useCallback(() => {
    window.requestAnimationFrame(() => rowRefs.current[0]?.focus?.());
  }, []);

  /* ───────────── patient change: fresh draft scope, never carry over ───────────── */
  useEffect(() => {
    if (!patientId) return;
    sweepExpiredDrafts(draftUserId);

    // A different patient is a different draft: reset the form first so no
    // value from another patient can survive the switch (§56).
    setItems([emptyItem()]);
    setNotes("");
    setErrors({ items: [] });
    setFormError(null);
    setSourceInfo(null);
    setDraftNotice(null);
    setDraftSavedAt(null);
    setStep("edit");
    setIdempotencyKey(makeIdempotencyKey());

    if (restoreTriedFor.current.has(patientId)) return;
    restoreTriedFor.current.add(patientId);

    const draft = loadDraft(draftUserId, patientId);
    if (!draft) return;
    const restored = draftToFormItems(draft);
    if (restored.length === 0) return;
    setItems(restored);
    if (draft.notes) setNotes(draft.notes);
    if (draft.prescriptionDate) setPrescriptionDate(draft.prescriptionDate);
    if (draft.doctorName) setDoctorName(draft.doctorName);
    if (draft.doctorLicense) setDoctorLicense(draft.doctorLicense);
    setSourceInfo({ source: draft.source ?? "draft", sourceLabel: "پیش‌نویس ذخیره‌شده" });
    setDraftNotice({ restored: true, savedAt: draft.savedAt });
    setStatusMessage(
      `پیش‌نویس ذخیره‌شده در این مرورگر بازیابی شد (${faNum(restored.length)} دارو).`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId, draftUserId]);

  /* ───────────── autosave (local only, debounced) — §18 ───────────── */
  useEffect(() => {
    if (!patientId) return undefined;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      const result = saveDraft(draftUserId, patientId, {
        items,
        notes,
        prescriptionDate,
        doctorName,
        doctorLicense,
        source: sourceInfo?.source ?? "manual",
      });
      if (result.saved) {
        setDraftSavedAt(Date.now());
        setDraftNotice((prev) => (prev?.error ? null : prev));
      } else if (result.error) {
        setDraftSavedAt(null);
        setDraftNotice({ error: result.error });
      } else {
        setDraftSavedAt(null);
      }
    }, 800);
    return () => clearTimeout(autosaveTimer.current);
  }, [
    patientId,
    items,
    notes,
    prescriptionDate,
    doctorName,
    doctorLicense,
    sourceInfo,
    draftUserId,
  ]);

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[index] };
      if (field === "medication") {
        item.medication = value;
        item.medicationId = value?.medication_id ?? "";
        item.medicationName = value?.name ?? "";
      } else {
        item[field] = value;
      }
      next[index] = item;
      return next;
    });
    if (step === "review") setStep("edit");
  };

  const addItemRow = () => setItems((prev) => [...prev, emptyItem()]);

  const removeItemRow = (index) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [emptyItem()]));

  /** Copy a whole source (template / previous prescription) into the draft. */
  const applyLines = useCallback(
    (lines, meta = {}) => {
      const { kept, dropped } = dedupeLines(lines);
      if (kept.length === 0) {
        setStatusMessage("منبع انتخاب‌شده داروی قابل کپی نداشت.");
        return;
      }
      const merged = kept.map((line) => ({ ...emptyItem(), ...line }));
      setItems(merged);
      setErrors({ items: [] });
      setFormError(null);
      setStep("edit");
      setSourceInfo({ source: meta.source ?? "source", sourceLabel: meta.sourceLabel ?? "" });
      // A new payload identity ⇒ a new idempotency key (never replay another
      // prescription's row).
      setIdempotencyKey(makeIdempotencyKey());
      setStatusMessage(
        `${faNum(merged.length)} دارو از «${meta.sourceLabel ?? "منبع انتخاب‌شده"}» در پیش‌نویس کپی شد.` +
          (dropped.length
            ? ` ${faNum(dropped.length)} داروی تکراری حذف شد.`
            : ""),
      );
      focusFirstRow();
    },
    [focusFirstRow],
  );

  /** Append ONE medication (recent / favorite) without disturbing the rest. */
  const appendLine = useCallback((line, meta = {}) => {
    if (!line?.medicationId) return;
    let appended = false;
    let duplicated = false;
    setItems((prev) => {
      if (existingMedicationIds(prev).has(line.medicationId)) {
        duplicated = true;
        return prev;
      }
      const next = [...prev];
      const row = { ...emptyItem(), ...line };
      const blankIndex = next.findIndex(
        (item) => !item.medicationId && !item.dosage && !item.quantity,
      );
      if (blankIndex >= 0) next[blankIndex] = row;
      else next.push(row);
      appended = true;
      return next;
    });
    setStep("edit");
    setSourceInfo({ source: meta.source ?? "medication", sourceLabel: line.medicationName ?? "" });
    setIdempotencyKey(makeIdempotencyKey());
    setStatusMessage(
      duplicated
        ? `«${line.medicationName || "این دارو"}» قبلاً در همین نسخه اضافه شده است.`
        : appended
          ? `«${line.medicationName || "دارو"}» به نسخه اضافه شد.`
          : "",
    );
    if (appended) focusFirstRow();
  }, [focusFirstRow]);

  const startBlank = useCallback(() => {
    setItems([emptyItem()]);
    setErrors({ items: [] });
    setFormError(null);
    setStep("edit");
    setSourceInfo({ source: "blank", sourceLabel: "نسخهٔ خالی" });
    setIdempotencyKey(makeIdempotencyKey());
    setStatusMessage("از نسخهٔ خالی شروع شد.");
    focusFirstRow();
  }, [focusFirstRow]);

  /** §20 — copying a previous value is an explicit action, field by field. */
  const applyPreviousValues = (index, value) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        dosage: value.dosage ?? next[index].dosage,
        quantity: value.quantity === null || value.quantity === undefined
          ? next[index].quantity
          : String(value.quantity),
        duration: value.duration ?? next[index].duration,
        instructions: value.instructions ?? next[index].instructions,
      };
      return next;
    });
    setStep("edit");
    setStatusMessage(`مقادیر نسخهٔ قبلی در ردیف ${faNum(index + 1)} کپی شد.`);
  };

  const discardDraft = () => {
    clearDraft(draftUserId, patientId);
    setItems([emptyItem()]);
    setNotes("");
    setErrors({ items: [] });
    setSourceInfo(null);
    setDraftNotice(null);
    setDraftSavedAt(null);
    setStep("edit");
    setIdempotencyKey(makeIdempotencyKey());
    setStatusMessage("پیش‌نویس محلی پاک شد و فرم خالی شد.");
  };

  /** Field-level Persian validation — an empty submit never reaches the API. */
  const validate = useCallback(() => {
    const next = { items: [] };

    if (!patientId) {
      next.patient = "بیمار را از فهرست اتصالات فعال انتخاب کنید.";
    }
    if (!prescriptionDate) {
      next.date = "تاریخ نسخه را وارد کنید.";
    }
    if (items.length === 0) {
      next.itemsGeneral = "حداقل یک دارو به نسخه اضافه کنید.";
    }

    const seen = new Set();
    items.forEach((item, index) => {
      const itemError = {};
      if (!item.medicationId) {
        itemError.medication = "دارو را انتخاب کنید.";
      } else if (seen.has(item.medicationId)) {
        // Domain rule (backend refuses duplicates with 400): say it up front.
        itemError.medication = "این دارو قبلاً در همین نسخه اضافه شده است.";
      } else {
        seen.add(item.medicationId);
      }
      if (!item.dosage.trim()) {
        itemError.dosage = "دوز را وارد کنید.";
      }
      const quantity = Number(item.quantity);
      if (item.quantity === "" || !Number.isInteger(quantity) || quantity <= 0) {
        itemError.quantity = "مقدار باید یک عدد صحیح مثبت باشد.";
      }
      next.items[index] = itemError;
    });

    setErrors(next);
    const hasItemErrors = next.items.some((e) => e && Object.keys(e).length > 0);
    return Boolean(!next.patient && !next.date && !next.itemsGeneral && !hasItemErrors);
  }, [patientId, prescriptionDate, items]);

  /** «بازبینی و ثبت» — validates, then shows the single confirmation view. */
  const goToReview = (event) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) {
      setStep("edit");
      setStatusMessage("چند مورد نیاز به اصلاح دارد؛ خطاها کنار همان فیلد نمایش داده شد.");
      focusFirstRow();
      return;
    }
    setStep("review");
    setStatusMessage("مرحلهٔ بازبینی: خلاصهٔ نسخه را تأیید کنید.");
    window.requestAnimationFrame(() => reviewHeadingRef.current?.focus?.());
  };

  const submitPrescription = async () => {
    setFormError(null);
    if (!validate()) {
      setStep("edit");
      setStatusMessage("چند مورد نیاز به اصلاح دارد؛ به فرم برگشتید.");
      focusFirstRow();
      return;
    }

    const payload = {
      patient_id: patientId,
      prescription_date: prescriptionDate,
      idempotency_key: idempotencyKey,
      items: items.map((item) => ({
        medication_id: item.medicationId,
        quantity: Number(item.quantity),
        dosage: item.dosage.trim(),
        ...(item.duration.trim() ? { duration: item.duration.trim() } : {}),
        ...(item.instructions.trim() ? { instructions: item.instructions.trim() } : {}),
      })),
    };
    if (doctorName.trim()) payload.doctor_name = doctorName.trim();
    if (doctorLicense.trim()) payload.doctor_license = doctorLicense.trim();
    if (notes.trim()) payload.notes = notes.trim();

    try {
      const res = await createMutation.mutateAsync(payload);
      const createdId = res?.data?.prescription_id ?? null;
      // Success = a REAL pending prescription. The local draft is finished and
      // is removed (it was never a prescription, only a working copy).
      clearDraft(draftUserId, patientId);
      setDraftSavedAt(null);
      setDraftNotice(null);
      restoreTriedFor.current.delete(patientId);
      setIdempotencyKey(makeIdempotencyKey());
      navigate(
        createdId ? `/pharmacy/prescriptions/${createdId}` : "/pharmacy/prescriptions",
      );
    } catch (error) {
      if (error?.code === "PATIENT_NOT_CONNECTABLE" || error?.status === 404) {
        setStep("edit");
        setErrors((prev) => ({
          ...prev,
          patient:
            "بیمار انتخاب‌شده اتصال فعالی با این داروخانه ندارد یا یافت نشد؛ فهرست بیماران را تازه‌سازی کنید.",
        }));
        connections.refetch();
      } else if (error?.status === 403) {
        setFormError("اجازهٔ ثبت نسخه ندارید (۴۰۳).");
      } else if (error?.status === 401) {
        setFormError("نشست شما نامعتبر است؛ دوباره وارد شوید (۴۰۱).");
      } else if (error?.status === 400) {
        setStep("edit");
        setFormError(`درخواست توسط سرور رد شد: ${error?.message ?? "اعتبارسنجی ناموفق"}`);
      } else {
        setFormError("ثبت نسخه ناموفق بود؛ لطفاً دوباره تلاش کنید.");
      }
      setStatusMessage("ثبت نسخه ناموفق بود؛ پیش‌نویس شما در همین مرورگر باقی است.");
    }
  };

  const lineCount = items.filter((item) => item.medicationId).length;

  return (
    <Box
      component="form"
      onSubmit={goToReview}
      noValidate
      className="p-6 min-h-screen"
    >
      {/* §61 — a single polite live region for status/validation announcements. */}
      <Box
        role="status"
        aria-live="polite"
        data-testid="rx-status-region"
        sx={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
      >
        {statusMessage}
      </Box>

      <Paper elevation={0} sx={{ border: 1, borderColor: "divider" }} className="p-6 max-w-5xl mx-auto">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          alignItems={{ sm: "flex-end" }}
          sx={{ mb: 2 }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" className="font-bold mb-2">
              ثبت نسخه
            </Typography>
            <Typography variant="body2" color="text.secondary">
              بیمار فقط از میان اتصالات فعال این داروخانه انتخاب می‌شود؛ ثبت نسخه
              بدون اتصال فعال ممکن نیست.
            </Typography>
          </Box>
          {draftSavedAt && (
            <Typography variant="caption" color="text.secondary" data-testid="draft-saved-at">
              پیش‌نویس ساعت {faTime(draftSavedAt)} ذخیره شد · {DRAFT_STORAGE_LABEL}
            </Typography>
          )}
        </Stack>

        {formError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        {/* ---------------- patient (connection-based; UNCHANGED) ---------------- */}
        <Stack spacing={1} sx={{ mb: 3 }}>
          <TextField
            select
            required
            label="بیمار (از اتصالات فعال)"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            error={Boolean(errors.patient)}
            helperText={errors.patient}
            disabled={connections.isPending || selectablePatients.length === 0}
            inputProps={{ "aria-label": "بیمار" }}
          >
            {selectablePatients.map((row) => (
              <MenuItem key={row.id} value={row.patient_id}>
                بیمار با شناسهٔ اتصال {row.patient_ref}
              </MenuItem>
            ))}
          </TextField>

          {connections.isPending && (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={16} aria-label="در حال دریافت اتصالات" />
              <Typography variant="caption" color="text.secondary">
                در حال دریافت بیماران متصل…
              </Typography>
            </Stack>
          )}

          {connections.isError && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => connections.refetch()}>
                  تلاش مجدد
                </Button>
              }
            >
              دریافت فهرست بیماران متصل ناموفق بود؛ بدون آن ثبت نسخه ممکن نیست.
            </Alert>
          )}

          {!connections.isPending && !connections.isError && selectablePatients.length === 0 && (
            <Alert
              severity="info"
              action={
                <Button
                  component={RouterLink}
                  to="/pharmacy/connections"
                  color="inherit"
                  size="small"
                >
                  صفحهٔ اتصالات
                </Button>
              }
            >
              هیچ بیمار متصلی با وضعیت فعال وجود ندارد. برای ثبت نسخه، ابتدا یک
              اتصال داروخانه با بیمار برقرار شود.
            </Alert>
          )}
        </Stack>

        {/* ---------------- local draft banner (§18) ---------------- */}
        {draftNotice?.restored && (
          <Alert
            severity="info"
            sx={{ mb: 2 }}
            data-testid="draft-restored-notice"
            action={
              <Button color="inherit" size="small" onClick={discardDraft}>
                پاک کردن و شروع دوباره
              </Button>
            }
          >
            پیش‌نویس ناتمام این بیمار بازیابی شد ({DRAFT_STORAGE_LABEL}
            {draftNotice.savedAt ? ` · ساعت ${faTime(draftNotice.savedAt)}` : ""}). پیش‌نویس
            نسخه نیست و فقط تا ثبت موفق نگه داشته می‌شود.
          </Alert>
        )}
        {draftNotice?.error && (
          <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setDraftNotice(null)}>
            {draftNotice.error}
          </Alert>
        )}

        {/* ---------------- start-with sources (§12) ---------------- */}
        {step === "edit" && (
          <StartWithPanel
            patientId={patientId}
            onApplyLines={applyLines}
            onAppendLine={appendLine}
            onStartBlank={startBlank}
            busy={createMutation.isPending}
            hasLines={lineCount > 0}
          />
        )}

        {step === "edit" && (
          <>
            <Stack spacing={2} direction={{ xs: "column", md: "row" }} sx={{ mb: 3 }}>
              <TextField
                label="تاریخ نسخه"
                type="date"
                required
                value={prescriptionDate}
                onChange={(e) => setPrescriptionDate(e.target.value)}
                error={Boolean(errors.date)}
                helperText={errors.date}
                InputLabelProps={{ shrink: true }}
                sx={{ flex: 1 }}
              />
              <TextField
                label="نام پزشک (اختیاری)"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                sx={{ flex: 1 }}
              />
              <TextField
                label="شماره پروانه پزشک (اختیاری)"
                value={doctorLicense}
                onChange={(e) => setDoctorLicense(e.target.value)}
                sx={{ flex: 1 }}
              />
            </Stack>

            <TextField
              label="یادداشت (اختیاری)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              multiline
              minRows={2}
              fullWidth
              sx={{ mb: 3 }}
            />

            <Divider className="mb-4" />

            {/* ---------------- medication schedule ---------------- */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ sm: "flex-end" }}
              sx={{ mb: 1 }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" className="mb-1">
                  داروها
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                  فیلدهای زمان‌بندی مطابق طرح واقعی داده: دوز، مقدار، مدت مصرف و
                  دستور مصرف. داروی تکراری در یک نسخه پذیرفته نمی‌شود.
                  {sourceInfo?.sourceLabel
                    ? ` منبع فعلی: ${sourceInfo.sourceLabel}.`
                    : ""}
                </Typography>
              </Box>
              <Button
                type="button"
                size="small"
                variant="outlined"
                startIcon={<BookmarkAddOutlinedIcon />}
                onClick={() => setTemplateDialogOpen(true)}
                disabled={lineCount === 0}
                data-testid="open-save-template"
                sx={{ textTransform: "none", whiteSpace: "nowrap" }}
              >
                ذخیرهٔ خطوط به‌عنوان قالب
              </Button>
            </Stack>

            {errors.itemsGeneral && (
              <Alert severity="error" sx={{ mb: 2, mt: 2 }}>
                {errors.itemsGeneral}
              </Alert>
            )}

            <Box sx={{ mt: 3 }}>
              {items.map((item, index) => (
                <ItemRow
                  key={index}
                  item={item}
                  index={index}
                  patientId={patientId}
                  itemError={errors.items?.[index]}
                  canRemove={items.length > 1}
                  previousValues={findPreviousValues(historyRows, item.medicationId)}
                  onApplyPrevious={applyPreviousValues}
                  onChange={handleItemChange}
                  onRemove={removeItemRow}
                  rowRef={(el) => {
                    rowRefs.current[index] = el;
                  }}
                />
              ))}
            </Box>

            <Button startIcon={<AddIcon />} onClick={addItemRow} variant="outlined" className="mb-6">
              افزودن دارو
            </Button>

            <Divider className="mb-6" />

            <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap", gap: 1 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={createMutation.isPending}
                data-testid="go-to-review"
                sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 600 }}
              >
                بازبینی و ثبت
              </Button>

              <Button
                type="button"
                variant="outlined"
                onClick={() => navigate("/pharmacy/prescriptions")}
                disabled={createMutation.isPending}
                sx={{ borderRadius: "12px", textTransform: "none" }}
              >
                انصراف
              </Button>
            </Stack>
          </>
        )}

        {/* ---------------- review step (§22) ---------------- */}
        {step === "review" && (
          <ReviewStep
            ref={reviewHeadingRef}
            patientRef={patientRef}
            prescriptionDate={prescriptionDate}
            doctorName={doctorName}
            doctorLicense={doctorLicense}
            notes={notes}
            items={items}
            onEdit={() => {
              setStep("edit");
              setStatusMessage("به ویرایش نسخه برگشتید.");
              focusFirstRow();
            }}
            onSubmit={submitPrescription}
            isSubmitting={createMutation.isPending}
          />
        )}
      </Paper>

      <SaveTemplateDialog
        open={templateDialogOpen}
        lines={items}
        onClose={() => setTemplateDialogOpen(false)}
        onSaved={({ name, count }) =>
          setStatusMessage(`قالب «${name}» با ${faNum(count)} دارو ذخیره شد.`)
        }
      />
    </Box>
  );
}
