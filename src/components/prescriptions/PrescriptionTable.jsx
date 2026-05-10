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

export default function PrescriptionTable({
  rows,
  loading,
  page,
  rowsPerPage,
  total,
  onPageChange,
  onRowsPerPageChange,
  onView,
  onApprove,
  onReject,
  onConfirm,
}) {
  return (
    <Paper className="rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <TableContainer>
        <Table>
          <TableHead className="bg-gray-50">
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Patient</strong></TableCell>
              <TableCell><strong>Date</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell><strong>Total Items</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Box className="flex justify-center items-center py-10">
                    <CircularProgress />
                  </Box>
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Box className="py-10 text-center">
                    <Typography variant="body1" className="text-gray-500 font-medium">
                      No prescriptions found
                    </Typography>
                    <Typography variant="body2" className="text-gray-400 mt-1">
                      Try changing the search or filters.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>#{row.id}</TableCell>
                  <TableCell>{row.patientName || "-"}</TableCell>
                  <TableCell>{row.createdAt || "-"}</TableCell>
                  <TableCell>
                    <PrescriptionStatusChip status={row.status} />
                  </TableCell>
                  <TableCell>{row.totalItems ?? 0}</TableCell>
                  <TableCell align="right">
                    <PrescriptionActions
                      row={row}
                      onView={onView}
                      onApprove={onApprove}
                      onReject={onReject}
                      onConfirm={onConfirm}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={onPageChange}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 20]}
      />
    </Paper>
  );
}
