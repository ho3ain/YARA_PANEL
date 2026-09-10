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
} from "@mui/material";
import PrescriptionStatusChip from "./PrescriptionStatusChip";
import PrescriptionActions from "./PrescriptionActions";

/**
 * Prescription rows follow the OpenAPI Prescription schema:
 * { prescription_id, patient_id, doctor_name, prescription_date, status, items[] }.
 * Row identity is the stable prescription_id — never the array index.
 *
 * Action callbacks are all optional; a callback that is not passed removes its
 * button, and with no callbacks at all the whole Actions column disappears
 * (the page must not offer actions the backend contract does not have).
 */
export default function PrescriptionTable({
  rows,
  loading,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  onView,
  onApprove,
  onReject,
  onConfirm,
  hasNextPage = false,
}) {
  const hasActions = Boolean(onView || onApprove || onReject || onConfirm);
  const columnCount = hasActions ? 6 : 5;

  // The search contract returns a bare array (no total), so the pager is fed
  // an honest synthetic count: enough to page forward while a next page exists.
  const syntheticCount = hasNextPage
    ? (page + 1) * rowsPerPage + 1
    : page * rowsPerPage + rows.length;

  return (
    <Paper className="rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <TableContainer>
        <Table>
          <TableHead className="bg-gray-50">
            <TableRow>
              <TableCell><strong>کد نسخه</strong></TableCell>
              <TableCell><strong>پزشک</strong></TableCell>
              <TableCell><strong>تاریخ</strong></TableCell>
              <TableCell><strong>وضعیت</strong></TableCell>
              <TableCell><strong>تعداد اقلام</strong></TableCell>
              {hasActions && (
                <TableCell align="right"><strong>عملیات</strong></TableCell>
              )}
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  <Box className="flex justify-center items-center py-10">
                    <CircularProgress />
                  </Box>
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  <Box className="py-10 text-center">
                    <Typography variant="body1" className="text-gray-500 font-medium">
                      نسخه‌ای یافت نشد
                    </Typography>
                    <Typography variant="body2" className="text-gray-400 mt-1">
                      جست‌وجو یا فیلترها را تغییر دهید.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.prescription_id ?? row.id} hover>
                  <TableCell>#{(row.prescription_id ?? row.id ?? "").slice(0, 8)}</TableCell>
                  <TableCell>{row.doctor_name || "-"}</TableCell>
                  <TableCell>{row.prescription_date || "-"}</TableCell>
                  <TableCell>
                    <PrescriptionStatusChip status={row.status} />
                  </TableCell>
                  <TableCell>{Array.isArray(row.items) ? row.items.length : 0}</TableCell>
                  {hasActions && (
                    <TableCell align="right">
                      <PrescriptionActions
                        row={row}
                        onView={onView}
                        onApprove={onApprove}
                        onReject={onReject}
                        onConfirm={onConfirm}
                      />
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
        onPageChange={onPageChange}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 20]}
      />
    </Paper>
  );
}
