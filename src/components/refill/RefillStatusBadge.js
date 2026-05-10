import { Chip } from "@mui/material";

const colorMap = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "error",
  FULFILLED: "primary",
};

export default function RefillStatusBadge({ status }) {
  return (
    <Chip
      label={status}
      color={colorMap[status] || "default"}
      size="small"
    />
  );
}
