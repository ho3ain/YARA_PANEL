import { Chip } from "@mui/material";

export default function StatusChip({ status }) {

  const map = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "error",
    COMPLETED: "default"
  };

  return (
    <Chip
      label={status}
      color={map[status] || "default"}
      size="small"
    />
  );
}
