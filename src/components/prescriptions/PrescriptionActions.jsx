import { IconButton, Tooltip, Stack } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import TaskAltIcon from "@mui/icons-material/TaskAlt";

export default function PrescriptionActions({
  row,
  onView,
  onApprove,
  onReject,
  onConfirm,
}) {
  return (
    <Stack direction="row" spacing={1}>
      <Tooltip title="View">
        <IconButton color="default" onClick={() => onView(row)}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="Approve">
        <span>
          <IconButton
            color="success"
            onClick={() => onApprove(row)}
            disabled={row.status !== "PENDING"}
          >
            <CheckCircleIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Reject">
        <span>
          <IconButton
            color="error"
            onClick={() => onReject(row)}
            disabled={row.status !== "PENDING"}
          >
            <CancelIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Confirm">
        <span>
          <IconButton
            color="primary"
            onClick={() => onConfirm(row)}
            disabled={row.status !== "APPROVED"}
          >
            <TaskAltIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}
