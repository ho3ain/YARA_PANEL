import { TextField, MenuItem, Paper } from "@mui/material";

export default function PrescriptionFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}) {
  return (
    <Paper className="p-4 rounded-2xl shadow-sm border border-gray-100 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="Search by patient / prescription id"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          fullWidth
          size="small"
        />

        <TextField
          select
          label="Filter by status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          fullWidth
          size="small"
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="PENDING">Pending</MenuItem>
          <MenuItem value="APPROVED">Approved</MenuItem>
          <MenuItem value="REJECTED">Rejected</MenuItem>
          <MenuItem value="CONFIRMED">Confirmed</MenuItem>
          <MenuItem value="DISPENSED">Dispensed</MenuItem>
        </TextField>
      </div>
    </Paper>
  );
}
