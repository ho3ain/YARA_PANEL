import { Card, CardContent, Typography, Button, Stack, Alert } from "@mui/material";
import RefillStatusBadge from "./RefillStatusBadge";

const STATUS_LABELS = {
  PENDING: "در انتظار رسیدگی",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
  FULFILLED: "تحویل‌شده",
};

const TERMINAL_STATUSES = new Set(["REJECTED", "FULFILLED"]);

/**
 * One refill row of the queue (OPS-071 + Phase-2 enrichment).
 *
 * Actions are driven ONLY by the server-provided `status` — the contract
 * carries no allowed_actions field, and the backend RefillStateMachine is the
 * sole authority (OPS-060):
 *   PENDING  → Approve / Reject (reject via the mandatory-reason dialog)
 *   APPROVED → Fulfill / Reject
 *   REJECTED, FULFILLED → terminal: NO action affordances at all. A
 *   fulfilled/rejected request must never render an Approve button, even
 *   disabled — a dead affordance on an irreversible state is a lie about the
 *   workflow.
 *
 * Phase-2 display fields come from the safe queue projection: the opaque
 * `patient_ref`, the resolved `medication_name` and the persisted `note`
 * (the reject reason — shown verbatim, because §38 requires the WHY to be
 * visible, not just stored). Missing values render an honest "—" or are
 * omitted; nothing is invented. `busy` disables the action buttons while a
 * lifecycle mutation is in flight (double-click protection, §40).
 */
export default function RefillRequestCard({
  refill,
  onApprove,
  onReject,
  onFulfill,
  busy = false,
}) {
  const isTerminal = TERMINAL_STATUSES.has(refill.status);
  const rejectReason =
    refill.status === "REJECTED" && refill.note ? refill.note : null;

  return (
    <Card
      sx={{ mb: 2 }}
      role="group"
      aria-label={`درخواست تمدید #${refill.id} — ${STATUS_LABELS[refill.status] ?? refill.status}`}
    >
      <CardContent>
        <Typography variant="h6" component="h3">
          درخواست تمدید #{refill.id}
        </Typography>

        <Typography variant="body2">
          بیمار: {refill.patient_ref ? <span dir="ltr">{refill.patient_ref}</span> : "—"}
        </Typography>

        <Typography variant="body2">
          دارو: {refill.medication_name || "—"}
        </Typography>

        <Typography variant="body2">
          شناسهٔ داروی بیمار: {refill.patient_medication_id}
        </Typography>

        <Typography variant="body2">
          تاریخ ثبت: {new Date(refill.created_at).toLocaleString("fa-IR")}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <RefillStatusBadge status={refill.status} />
        </Stack>

        {rejectReason && (
          <Alert severity="error" variant="outlined" sx={{ mt: 1.5 }}>
            دلیل رد: {rejectReason}
          </Alert>
        )}

        {refill.status === "PENDING" && (
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              color="success"
              disabled={busy}
              onClick={() => onApprove(refill)}
            >
              تأیید
            </Button>

            <Button
              variant="contained"
              color="error"
              disabled={busy}
              onClick={() => onReject(refill)}
            >
              رد
            </Button>
          </Stack>
        )}

        {refill.status === "APPROVED" && (
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              disabled={busy}
              onClick={() => onFulfill(refill)}
            >
              ثبت تحویل
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={busy}
              onClick={() => onReject(refill)}
            >
              رد
            </Button>
          </Stack>
        )}

        {isTerminal && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
            وضعیت نهایی ({STATUS_LABELS[refill.status] ?? refill.status})؛ این
            درخواست دیگر قابل تغییر نیست.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
