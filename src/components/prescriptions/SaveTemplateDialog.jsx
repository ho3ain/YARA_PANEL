import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useCreatePrescriptionTemplate } from "../../api/hooks";

/** Server error codes → Persian copy (the raw code is never rendered). */
const TEMPLATE_ERROR_COPY = {
  PRESCRIPTION_TEMPLATE_NAME_TAKEN: "قالبی با این نام دارید؛ نام دیگری انتخاب کنید.",
  PRESCRIPTION_TEMPLATE_NAME_BLANK: "نام قالب نمی‌تواند خالی باشد.",
  PRESCRIPTION_TEMPLATE_NAME_TOO_LONG: "نام قالب بیش از حد طولانی است.",
  PRESCRIPTION_TEMPLATE_DUPLICATE_MEDICATION:
    "یک دارو در قالب تکرار شده است؛ نسخهٔ تکراری را حذف کنید.",
  PRESCRIPTION_TEMPLATE_NO_ITEMS: "برای ذخیرهٔ قالب حداقل یک دارو لازم است.",
};

/**
 * QUICK PRESCRIPTION — «ذخیره به‌عنوان قالب» (§24, §25).
 *
 * The template stores the current draft's medication lines with NO patient
 * identity: patient, doctor and note fields are never carried in (§55). Saving
 * a template never submits anything and never touches an existing prescription.
 */
export default function SaveTemplateDialog({ open, lines = [], onClose, onSaved }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState(false);
  const [formError, setFormError] = useState(null);
  const createMutation = useCreatePrescriptionTemplate();

  // A fresh dialog never inherits the previous attempt's name or error.
  useEffect(() => {
    if (!open) return;
    setName("");
    setPin(false);
    setFormError(null);
  }, [open]);

  const usableLines = lines.filter((line) => line?.medicationId);

  const submit = async (event) => {
    event.preventDefault();
    setFormError(null);

    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("نام قالب را وارد کنید.");
      return;
    }
    if (usableLines.length === 0) {
      setFormError("ابتدا حداقل یک دارو به نسخه اضافه کنید تا قالبی برای ذخیره باشد.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        name: trimmed,
        is_favorite: pin,
        items: usableLines.map((line) => ({
          medication_id: line.medicationId,
          ...(line.customName?.trim() ? { custom_name: line.customName.trim() } : {}),
          ...(line.dosage?.trim() ? { dosage: line.dosage.trim() } : {}),
          ...(line.quantity !== "" && line.quantity !== null && line.quantity !== undefined
            ? { quantity: Number(line.quantity) }
            : {}),
          ...(line.duration?.trim() ? { duration: line.duration.trim() } : {}),
          ...(line.instructions?.trim() ? { instructions: line.instructions.trim() } : {}),
        })),
      });
      onSaved?.({ name: trimmed, count: usableLines.length });
      onClose();
    } catch (error) {
      setFormError(
        TEMPLATE_ERROR_COPY[error?.code] ??
          (error?.status === 409
            ? "ذخیرهٔ قالب به دلیل تداخل با دادهٔ موجود ناموفق بود."
            : "ذخیرهٔ قالب ناموفق بود؛ خطوط نسخه دست‌نخورده باقی مانده‌اند."),
      );
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle>ذخیرهٔ خطوط به‌عنوان قالب</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            قالب فقط داروها و مقادیرشان را نگه می‌دارد — بدون نام بیمار، بدون
            پزشک و بدون یادداشت. بعداً می‌توانید آن را برای هر بیماری کپی کنید.
          </Typography>

          {formError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError(null)}>
              {formError}
            </Alert>
          )}

          <TextField
            autoFocus
            fullWidth
            required
            label="نام قالب"
            placeholder="مثلاً: نسخهٔ فشار خون — روتین"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={Boolean(formError) && !name.trim()}
            inputProps={{ maxLength: 120, "aria-label": "نام قالب" }}
          />

          <FormControlLabel
            sx={{ mt: 1 }}
            control={
              <Checkbox
                checked={pin}
                onChange={(event) => setPin(event.target.checked)}
                inputProps={{ "aria-label": "پین کردن قالب" }}
              />
            }
            label="پین کردن (در فهرست «شروع با» بالا دیده شود)"
          />

          <Divider sx={{ my: 2 }} />

          <Typography variant="caption" color="text.secondary">
            {usableLines.length.toLocaleString("fa-IR")} دارو ذخیره می‌شود:
          </Typography>
          <Stack spacing={0.5} sx={{ mt: 0.5 }}>
            {usableLines.map((line, index) => (
              <Typography key={index} variant="caption">
                • {line.medicationName || line.customName || "دارو"}
                {line.dosage ? ` — دوز: ${line.dosage}` : ""}
                {line.quantity ? ` — مقدار: ${line.quantity}` : ""}
              </Typography>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} color="inherit" sx={{ textTransform: "none" }}>
            انصراف
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={createMutation.isPending}
            data-testid="save-template-submit"
            sx={{ textTransform: "none" }}
          >
            {createMutation.isPending ? "در حال ذخیره…" : "ذخیرهٔ قالب"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
