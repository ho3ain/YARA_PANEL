import Chip from "@mui/material/Chip";

import {
  PRESCRIPTION_STATUS_LABELS,
  prescriptionStatusLabel,
} from "../../utils/prescriptionStatus";

/**
 * Status chip over the REAL DB-pinned vocabulary (CHK_prescription_status_valid).
 * The previous map carried invented statuses (APPROVED/CONFIRMED/DISPENSED)
 * that exist nowhere in the prescription contract — Phase-2 removed them.
 * Unknown values render the raw token honestly (never a fabricated label).
 */
const STATUS_COLORS = {
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "error",
  CONVERTED: "primary",
  CANCELLED: "default",
  EXPIRED: "default",
  FILLED: "success",
};

export default function PrescriptionStatusChip({ status }) {
  const known = Boolean(PRESCRIPTION_STATUS_LABELS[status]);

  return (
    <Chip
      label={prescriptionStatusLabel(status)}
      color={STATUS_COLORS[status] ?? "default"}
      variant={known ? "filled" : "outlined"}
      size="small"
      sx={{ fontWeight: 600 }}
    />
  );
}
