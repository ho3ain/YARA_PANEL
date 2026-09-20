import { useState } from "react";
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
import { Link as RouterLink, useNavigate } from "react-router-dom";

import {
  useCreatePrescriptionMutation,
  useMedicationInteractionCheck,
  usePharmacyConnections,
} from "../../api/hooks";
import MedicationSelector from "../../components/medications/MedicationSelector";
import DrugInteractionAlert from "../../components/medications/DrugInteractionAlert";

/**
 * ثبت نسخه — Phase-2 (PHR-003).
 *
 * REAL-DATA RULES this page lives by:
 *  - بیماران فقط از فهرست اتصالات ACTIVE همین داروخانه انتخاب می‌شوند
 *    (معماری اتصال Phase-1 — بدون جست‌وجوی PII، بدون ورود دستی شناسه).
 *    سرور هم همان قاعده را با 404 PATIENT_NOT_CONNECTABLE اجرایی می‌کند.
 *  - فقط فیلدهایی پیشنهاد می‌شوند که واقعاً ذخیره می‌شوند (دوز، مقدار، مدت،
 *    دستور مصرف). فیلدهای frequency_per_day/suggested_times در DTO قدیمی
 *    وجود دارند ولی ستون دیتابیس ندارند — پیشنهاد دادنشان قابلیت جعلی است.
 *  - قاعدهٔ دامنه برای داروی تکراری: بک‌اند نسخه با داروی تکراری را رد
 *    می‌کند (۴۰۰)؛ UI همان قاعده را صادقانه از قبل نشان می‌دهد.
 *  - بررسی تداخل از موتور واقعی (جدول drug_interactions) می‌آید؛ هر پاسخ
 *    حالت صادقانهٔ خودش را دارد — خطا هرگز «بدون تداخل» نمایش داده نمی‌شود.
 *  - ارسال دوباره با idempotency_key و غیرفعال شدن دکمه در جریان درخواست
 *    محافظت می‌شود؛ موفقیت = نسخهٔ PENDING واقعی که در فهرست دیده می‌شود.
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

const emptyItem = () => ({
  medication: null,
  medicationId: "",
  medicationName: "",
  dosage: "",
  quantity: "",
  duration: "",
  instructions: "",
});

/** One medication row + its own connection-gated interaction check. */
function ItemRow({ item, index, patientId, itemError, canRemove, onChange, onRemove }) {
  const check = useMedicationInteractionCheck(patientId, item.medicationId);

  return (
    <Paper className="p-4 mb-4 border border-gray-100 rounded-xl" data-testid={`item-row-${index}`}>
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

  const [patientId, setPatientId] = useState("");
  const [prescriptionDate, setPrescriptionDate] = useState(todayISO());
  const [doctorName, setDoctorName] = useState("");
  const [doctorLicense, setDoctorLicense] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([emptyItem()]);
  const [errors, setErrors] = useState({ items: [] });
  const [formError, setFormError] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);

  const connections = usePharmacyConnections("active");
  const createMutation = useCreatePrescriptionMutation();

  const connectionRows = Array.isArray(connections.data) ? connections.data : [];
  const selectablePatients = connectionRows.filter((row) => row.patient_id);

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
  };

  const addItemRow = () => setItems((prev) => [...prev, emptyItem()]);

  const removeItemRow = (index) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  /** Field-level Persian validation — an empty submit never reaches the API. */
  const validate = () => {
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
    const hasItemErrors = next.items.some(
      (e) => e && Object.keys(e).length > 0,
    );
    return Boolean(
      !next.patient && !next.date && !next.itemsGeneral && !hasItemErrors,
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);

    if (!validate()) return;

    const payload = {
      patient_id: patientId,
      prescription_date: prescriptionDate,
      idempotency_key: idempotencyKey,
      items: items.map((item) => ({
        medication_id: item.medicationId,
        quantity: Number(item.quantity),
        dosage: item.dosage.trim(),
        ...(item.duration.trim() ? { duration: item.duration.trim() } : {}),
        ...(item.instructions.trim()
          ? { instructions: item.instructions.trim() }
          : {}),
      })),
    };
    if (doctorName.trim()) payload.doctor_name = doctorName.trim();
    if (doctorLicense.trim()) payload.doctor_license = doctorLicense.trim();
    if (notes.trim()) payload.notes = notes.trim();

    try {
      const res = await createMutation.mutateAsync(payload);
      const createdId = res?.data?.prescription_id ?? null;
      // Success = a REAL pending prescription: the mutation already
      // invalidated the list/dashboard caches, and we land on the created
      // prescription's own detail page (server truth, never a local fake).
      setIdempotencyKey(makeIdempotencyKey());
      navigate(
        createdId
          ? `/pharmacy/prescriptions/${createdId}`
          : "/pharmacy/prescriptions",
      );
    } catch (error) {
      if (error?.code === "PATIENT_NOT_CONNECTABLE" || error?.status === 404) {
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
        setFormError(
          `درخواست توسط سرور رد شد: ${error?.message ?? "اعتبارسنجی ناموفق"}`,
        );
      } else {
        setFormError("ثبت نسخه ناموفق بود؛ لطفاً دوباره تلاش کنید.");
      }
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate className="p-6 bg-gray-50 min-h-screen">
      <Paper className="p-6 rounded-2xl shadow-sm border border-gray-100 max-w-5xl mx-auto">
        <Typography variant="h5" className="font-bold mb-2">
          ثبت نسخه
        </Typography>
        <Typography variant="body2" color="text.secondary" className="mb-6">
          بیمار فقط از میان اتصالات فعال این داروخانه انتخاب می‌شود؛ ثبت نسخه
          بدون اتصال فعال ممکن نیست.
        </Typography>

        {formError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        {/* ---------------- patient (connection-based) ---------------- */}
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
        <Typography variant="h6" className="mb-1">
          داروها
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 3 }}>
          فیلدهای زمان‌بندی مطابق طرح واقعی داده: دوز، مقدار، مدت مصرف و دستور
          مصرف. داروی تکراری در یک نسخه پذیرفته نمی‌شود.
        </Typography>

        {errors.itemsGeneral && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errors.itemsGeneral}
          </Alert>
        )}

        {items.map((item, index) => (
          <ItemRow
            key={index}
            item={item}
            index={index}
            patientId={patientId}
            itemError={errors.items?.[index]}
            canRemove={items.length > 1}
            onChange={handleItemChange}
            onRemove={removeItemRow}
          />
        ))}

        <Button
          startIcon={<AddIcon />}
          onClick={addItemRow}
          variant="outlined"
          className="mb-6"
        >
          افزودن دارو
        </Button>

        <Divider className="mb-6" />

        <Stack direction="row" spacing={2}>
          <Button
            type="submit"
            variant="contained"
            disabled={createMutation.isPending}
            sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 600 }}
          >
            {createMutation.isPending ? "در حال ثبت…" : "ثبت نسخه"}
          </Button>

          <Button
            variant="outlined"
            onClick={() => navigate("/pharmacy/prescriptions")}
            disabled={createMutation.isPending}
            sx={{ borderRadius: "12px", textTransform: "none" }}
          >
            انصراف
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
