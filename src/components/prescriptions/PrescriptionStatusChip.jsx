import Chip from "@mui/material/Chip";

const statusMap = {
  PENDING: { label: "Pending", color: "warning" },
  APPROVED: { label: "Approved", color: "success" },
  REJECTED: { label: "Rejected", color: "error" },
  CONFIRMED: { label: "Confirmed", color: "primary" },
  DISPENSED: { label: "Dispensed", color: "info" },
};

export default function PrescriptionStatusChip({ status }) {
  const config = statusMap[status] || {
    label: status || "Unknown",
    color: "default",
  };

  return (
    <Chip
      label={config.label}
      color={config.color}
      size="small"
      variant="filled"
      sx={{ fontWeight: 600 }}
    />
  );
}
