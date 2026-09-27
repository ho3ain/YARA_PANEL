import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

import { usePatientPrescriptionHistory } from "../../api/hooks";
import {
  prescriptionItemToLine,
  rowToLines,
} from "../../utils/prescriptionSources";

const faDate = (value) => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("fa-IR");
};

/**
 * QUICK PRESCRIPTION — «نسخه‌های قبلی این بیمار» as a copy-source (§12, §16).
 *
 * These are THIS pharmacist's own submitted prescriptions for the selected
 * connected patient (the backend scopes the search to the acting pharmacist and
 * to the active connection). «استفادهٔ مجدد» copies the lines into a NEW draft;
 * the submitted prescription itself is immutable and is never touched (§17).
 */
export default function PatientHistoryList({ patientId, onApplyLines, busy = false }) {
  const [expanded, setExpanded] = useState(null);
  const history = usePatientPrescriptionHistory(patientId, { limit: 20 });

  const rows = useMemo(
    () => (Array.isArray(history.data) ? history.data : []),
    [history.data],
  );

  if (!patientId) {
    return (
      <Alert severity="info">
        برای دیدن نسخه‌های قبلی، ابتدا بیمار را از فهرست اتصالات فعال انتخاب کنید.
      </Alert>
    );
  }

  return (
    <Stack spacing={2}>
      {history.isPending && (
        <Stack direction="row" spacing={1} alignItems="center">
          <CircularProgress size={16} aria-label="در حال دریافت نسخه‌های قبلی" />
          <Typography variant="caption" color="text.secondary">
            در حال دریافت نسخه‌های قبلی این بیمار…
          </Typography>
        </Stack>
      )}

      {history.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => history.refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت نسخه‌های قبلی ناموفق بود؛ می‌توانید نسخه را دستی وارد کنید.
        </Alert>
      )}

      {!history.isPending && !history.isError && rows.length === 0 && (
        <Alert severity="info">
          نسخهٔ ثبت‌شده‌ای از شما برای این بیمار پیدا نشد. می‌توانید از قالب‌ها
          شروع کنید یا نسخه را دستی وارد کنید.
        </Alert>
      )}

      <Stack spacing={1} data-testid="patient-history-list">
        {rows.map((row) => {
          const isOpen = expanded === row.prescription_id;
          const lines = rowToLines(row, prescriptionItemToLine);
          return (
            <Box
              key={row.prescription_id}
              data-testid={`history-row-${row.prescription_id}`}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                p: 1.5,
                bgcolor: "background.paper",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexWrap: "wrap" }}>
                    <Typography variant="body2" fontWeight={600}>
                      نسخهٔ {faDate(row.prescription_date) || "بدون تاریخ"}
                    </Typography>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={String(row.status ?? "").toLowerCase()}
                      sx={{ height: 18, textTransform: "uppercase" }}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {lines.length.toLocaleString("fa-IR")} دارو
                    {row.doctor_name ? ` · پزشک: ${row.doctor_name}` : ""}
                    {row.notes ? " · دارای یادداشت" : ""}
                  </Typography>
                </Box>

                <IconButton
                  size="small"
                  aria-expanded={isOpen}
                  aria-label={isOpen ? "بستن پیش‌نمایش نسخه" : "پیش‌نمایش نسخه"}
                  onClick={() => setExpanded(isOpen ? null : row.prescription_id)}
                >
                  {isOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>

                <Button
                  size="small"
                  variant="outlined"
                  disabled={busy || lines.length === 0}
                  onClick={() =>
                    onApplyLines(lines, {
                      source: "previous-prescription",
                      sourceLabel: `نسخهٔ ${faDate(row.prescription_date) || row.prescription_id}`,
                      sourcePrescriptionId: row.prescription_id,
                    })
                  }
                  sx={{ textTransform: "none", whiteSpace: "nowrap" }}
                >
                  استفادهٔ مجدد
                </Button>
              </Stack>

              <Collapse in={isOpen}>
                <Divider sx={{ my: 1 }} />
                <Stack spacing={0.5}>
                  {lines.map((line, index) => (
                    <Typography key={index} variant="caption" color="text.secondary">
                      • {line.medicationName || line.customName || "دارو"}
                      {line.dosage ? ` — دوز: ${line.dosage}` : ""}
                      {line.quantity ? ` — مقدار: ${line.quantity}` : ""}
                      {line.duration ? ` — مدت: ${line.duration}` : ""}
                      {line.instructions ? ` — ${line.instructions}` : ""}
                    </Typography>
                  ))}
                  {row.notes && (
                    <Typography variant="caption" color="text.secondary">
                      یادداشت نسخهٔ قبلی: {row.notes}
                    </Typography>
                  )}
                </Stack>
              </Collapse>
            </Box>
          );
        })}
      </Stack>

      {rows.length > 0 && (
        <Typography variant="caption" color="text.secondary">
          نسخه‌های ثبت‌شده تغییرناپذیرند؛ «استفادهٔ مجدد» فقط یک پیش‌نویس جدید می‌سازد.
        </Typography>
      )}
    </Stack>
  );
}
