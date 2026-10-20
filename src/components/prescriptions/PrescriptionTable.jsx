import {
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  TablePagination,
  CircularProgress,
  Typography,
  Box,
  Button,
} from "@mui/material";
import PrescriptionStatusChip from "./PrescriptionStatusChip";

/**
 * Prescription rows follow the Phase-2 safe projection (OpenAPI
 * PharmacyPrescriptionRow): { prescription_id, patient_ref, doctor_name,
 * prescription_date, status, items[{medication_name,…}] }. Row identity is
 * the stable prescription_id — never the array index.
 *
 * Phase-2 (§13): prescriptions have NO approve/reject/confirm actions on
 * this workspace's contract — those decisions live ONLY on the refill queue
 * (OPS-060). The previous icon buttons called REFILL endpoints with a
 * prescription id; they are gone, and the only row action is "view".
 *
 * Patient identity column shows the opaque connection ref (patient_ref) —
 * the safe identity from the Phase-1 architecture; no PII is available in
 * this payload and none is invented.
 */
const faNum = (n) => Number(n).toLocaleString("fa-IR");

/** Honest date rendering: real dates in fa-IR, anything else as a "—". */
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fa-IR");
}

function medicationSummary(items) {
  if (!Array.isArray(items) || items.length === 0) return "—";
  const names = items
    .map((i) => i.medication_name || i.custom_name)
    .filter(Boolean);
  if (names.length === 0) return `${faNum(items.length)} قلم`;
  const shown = names.slice(0, 2).join("، ");
  const rest = items.length - Math.min(names.length, 2);
  return rest > 0 ? `${shown} و ${faNum(rest)} قلم دیگر` : shown;
}

export default function PrescriptionTable({
  rows,
  loading,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  onView,
  hasNextPage = false,
}) {
  // The search contract returns a bare array (no total), so the pager is fed
  // an honest synthetic count: enough to page forward while a next page exists.
  const syntheticCount = hasNextPage
    ? (page + 1) * rowsPerPage + 1
    : page * rowsPerPage + rows.length;

  return (
    <Paper elevation={0} sx={{ border: 1, borderColor: "divider", overflow: "hidden" }}>
      <TableContainer>
        <Table>
          <TableHead sx={{ bgcolor: "action.hover" }}>
            <TableRow>
              <TableCell><strong>کد نسخه</strong></TableCell>
              <TableCell><strong>بیمار</strong></TableCell>
              <TableCell><strong>پزشک</strong></TableCell>
              <TableCell><strong>تاریخ</strong></TableCell>
              <TableCell><strong>وضعیت</strong></TableCell>
              <TableCell><strong>داروها</strong></TableCell>
              {onView && (
                <TableCell align="right"><strong>عملیات</strong></TableCell>
              )}
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={onView ? 7 : 6}>
                  <Box className="flex justify-center items-center py-10">
                    <CircularProgress aria-label="در حال دریافت نسخه‌ها" />
                  </Box>
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={onView ? 7 : 6}>
                  <Box className="py-10 text-center">
                    <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
                      نسخه‌ای یافت نشد
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      جست‌وجو یا فیلترها را تغییر دهید.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.prescription_id ?? row.id} hover>
                  <TableCell>#{(row.prescription_id ?? row.id ?? "").slice(0, 8)}</TableCell>
                  <TableCell>
                    {row.patient_ref ? (
                      <Typography variant="body2" component="span" dir="ltr">
                        {row.patient_ref}
                      </Typography>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{row.doctor_name || "—"}</TableCell>
                  <TableCell>{formatDate(row.prescription_date)}</TableCell>
                  <TableCell>
                    <PrescriptionStatusChip status={row.status} />
                  </TableCell>
                  <TableCell>{medicationSummary(row.items)}</TableCell>
                  {onView && (
                    <TableCell align="right">
                      <Button size="small" onClick={() => onView(row)}>
                        مشاهده
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={syntheticCount}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 25]}
        labelRowsPerPage="تعداد در صفحه"
        labelDisplayedRows={({ from, to }) => `${faNum(from)}–${faNum(to)}`}
        nextIconButtonProps={{
          disabled: !hasNextPage,
          "aria-label": "صفحهٔ بعد",
        }}
        backIconButtonProps={{ "aria-label": "صفحهٔ قبل" }}
      />
    </Paper>
  );
}
