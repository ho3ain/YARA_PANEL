import { TextField, MenuItem, Paper } from "@mui/material";

import {
  PRESCRIPTION_STATUSES,
  PRESCRIPTION_STATUS_LABELS,
} from "../../utils/prescriptionStatus";

/**
 * Phase-2 filters — honest about what the backend actually supports:
 *  - the search term matches the prescription ID and NOTES only
 *    (SearchPrescriptionsDto → CAST(prescription_id) ILIKE / notes ILIKE).
 *    There is NO patient-name search on this contract (no PII search exists),
 *    so the label says exactly what it does.
 *  - the status list is the REAL DB vocabulary — the previous
 *    APPROVED/CONFIRMED/DISPENSED options were invented statuses that could
 *    never match a row.
 */
export default function PrescriptionFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}) {
  return (
    <Paper elevation={0} sx={{ border: 1, borderColor: "divider", mb: 2 }} className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="جست‌وجو در کد نسخه یا یادداشت"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          fullWidth
          size="small"
          inputProps={{ "aria-label": "جست‌وجو در کد نسخه یا یادداشت" }}
        />

        <TextField
          select
          label="فیلتر وضعیت"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          fullWidth
          size="small"
          inputProps={{ "aria-label": "فیلتر وضعیت" }}
        >
          <MenuItem value="">همه وضعیت‌ها</MenuItem>
          {PRESCRIPTION_STATUSES.map((value) => (
            <MenuItem key={value} value={value}>
              {PRESCRIPTION_STATUS_LABELS[value]}
            </MenuItem>
          ))}
        </TextField>
      </div>
    </Paper>
  );
}
