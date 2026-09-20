import { Chip } from "@mui/material";

/**
 * Refill status badge — the LOCKED OPS-060 vocabulary, with Persian labels.
 * Unknown values render the raw token (never a fabricated translation).
 */
const STATUS_META = {
  PENDING: { label: "در انتظار رسیدگی", color: "warning" },
  APPROVED: { label: "تأییدشده", color: "success" },
  REJECTED: { label: "ردشده", color: "error" },
  FULFILLED: { label: "تحویل‌شده", color: "primary" },
};

export default function RefillStatusBadge({ status }) {
  const meta = STATUS_META[status];
  return (
    <Chip
      label={meta ? meta.label : String(status ?? "")}
      color={meta ? meta.color : "default"}
      variant={meta ? "filled" : "outlined"}
      size="small"
    />
  );
}
