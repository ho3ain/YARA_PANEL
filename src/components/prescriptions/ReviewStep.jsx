import { forwardRef } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";

const faDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("fa-IR");
};

/**
 * QUICK PRECISION §22 — the compact review step before submission.
 *
 * A single confirmation view (never a chain of dialogs): patient, date, the
 * medication lines with exactly the persisted fields, the optional doctor and
 * the note. «ویرایش» returns to the same form with its state intact; «ثبت
 * نسخه» submits through the SAME canonical endpoint the form always used.
 */
const ReviewStep = forwardRef(function ReviewStep(
  {
    patientRef,
    prescriptionDate,
    doctorName,
    doctorLicense,
    notes,
    items = [],
    onEdit,
    onSubmit,
    isSubmitting = false,
    submitDisabled = false,
  },
  headingRef,
) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, borderRadius: 3, mb: 3 }}
      data-testid="prescription-review"
    >
      <Typography
        ref={headingRef}
        tabIndex={-1}
        variant="h6"
        sx={{ mb: 0.5, outline: "none" }}
      >
        بازبینی نسخه
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
        این خلاصه فقط برای تأیید نهایی است؛ با «ثبت نسخه» همان مسیر همیشگی ثبت
        اجرا می‌شود و نسخهٔ ثبت‌شده دیگر قابل ویرایش نخواهد بود.
      </Typography>

      {items.length === 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          هیچ دارویی در این نسخه نیست؛ پیش از ثبت حداقل یک دارو اضافه کنید.
        </Alert>
      )}

      <Stack spacing={0.5} sx={{ mb: 2 }}>
        <Typography variant="body2">
          <Box component="span" fontWeight={700}>بیمار: </Box>
          {patientRef || "—"}
        </Typography>
        <Typography variant="body2">
          <Box component="span" fontWeight={700}>تاریخ نسخه: </Box>
          {faDate(prescriptionDate)}
        </Typography>
        {(doctorName || doctorLicense) && (
          <Typography variant="body2">
            <Box component="span" fontWeight={700}>پزشک: </Box>
            {[doctorName, doctorLicense].filter(Boolean).join(" — ")}
          </Typography>
        )}
        {notes?.trim() && (
          <Typography variant="body2">
            <Box component="span" fontWeight={700}>یادداشت: </Box>
            {notes.trim()}
          </Typography>
        )}
      </Stack>

      <Divider sx={{ mb: 2 }} />

      <TableContainer>
        <Table size="small" aria-label="داروهای نسخه در حال بازبینی">
          <TableHead>
            <TableRow>
              <TableCell>دارو</TableCell>
              <TableCell>دوز</TableCell>
              <TableCell align="center">مقدار</TableCell>
              <TableCell>مدت مصرف</TableCell>
              <TableCell>دستور مصرف</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item, index) => (
              <TableRow key={index} data-testid={`review-row-${index}`}>
                <TableCell>
                  {item.medicationName || item.customName || "—"}
                  {item.customName && item.medicationName ? (
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                      ({item.customName})
                    </Typography>
                  ) : null}
                </TableCell>
                <TableCell>{item.dosage || "—"}</TableCell>
                <TableCell align="center">
                  {item.quantity === "" || item.quantity === null ? "—" : Number(item.quantity).toLocaleString("fa-IR")}
                </TableCell>
                <TableCell>{item.duration || "—"}</TableCell>
                <TableCell>{item.instructions || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={isSubmitting || submitDisabled || items.length === 0}
          data-testid="review-submit"
          sx={{ textTransform: "none", fontWeight: 600 }}
        >
          {isSubmitting ? "در حال ثبت…" : "ثبت نسخه"}
        </Button>
        <Button
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={onEdit}
          disabled={isSubmitting}
          data-testid="review-edit"
          sx={{ textTransform: "none" }}
        >
          ویرایش
        </Button>
      </Stack>
    </Paper>
  );
});

export default ReviewStep;
